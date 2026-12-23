package dev.cargopilot.platform.auth;

import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.common.web.Problem;
import dev.cargopilot.platform.auth.AuthController.TokenResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class TokenService {
    private static final int MAX_FAILURES = 5;
    private static final String USER_COLUMNS =
            "id, login_id, password_hash, display_name, role_code, active, coalesce(locked_until > now(), false) as locked";

    private record User(long id, String loginId, String passwordHash, String displayName, String roleCode, boolean active, boolean locked) {}

    private record Stored(UUID familyId, long userId, boolean usable, boolean spent) {}

    private final JdbcClient jdbc;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final TokenProperties properties;
    private final TenantRegistry tenants;
    private final SecureRandom random = new SecureRandom();
    private final String decoyHash;

    TokenService(JdbcClient jdbc, PasswordEncoder passwords, JwtEncoder encoder, TokenProperties properties, TenantRegistry tenants) {
        this.jdbc = jdbc;
        this.passwords = passwords;
        this.encoder = encoder;
        this.properties = properties;
        this.tenants = tenants;
        this.decoyHash = passwords.encode("no user has this password");
    }

    /** An unknown or inactive company answers exactly like a wrong password, and takes as long. */
    void checkTenant(String tenant) {
        if (!tenants.isActive(tenant)) {
            passwords.matches("", decoyHash);
            throw badCredentials();
        }
    }

    /** Keeps the failure count although the call is refused, hence noRollbackFor. */
    @Transactional(noRollbackFor = Problem.class)
    TokenResponse login(String loginId, String password) {
        var user = jdbc.sql("select " + USER_COLUMNS + " from platform.app_user where login_id = ?")
                .param(loginId).query(User.class).optional().orElse(null);
        // Hash even for an unknown user, so timing does not tell which logins exist.
        boolean matches = passwords.matches(password, user == null ? decoyHash : user.passwordHash());
        if (user == null || !user.active() || user.locked()) {
            throw badCredentials();
        }
        if (!matches) {
            jdbc.sql("""
                    update platform.app_user set
                      locked_until = case when failed_logins + 1 >= ? then now() + interval '15 minutes' end,
                      failed_logins = case when failed_logins + 1 >= ? then 0 else failed_logins + 1 end
                    where id = ?""").params(MAX_FAILURES, MAX_FAILURES, user.id()).update();
            throw badCredentials();
        }
        jdbc.sql("update platform.app_user set failed_logins = 0, locked_until = null where id = ? and failed_logins > 0")
                .param(user.id()).update();
        return issue(user, UUID.randomUUID());
    }

    @Transactional(noRollbackFor = Problem.class)
    TokenResponse refresh(String token) {
        var stored = jdbc.sql("""
                        select family_id, user_id, not revoked and expires_at > now() as usable, spent_at is not null as spent
                        from platform.refresh_token where token_hash = ? for update""")
                .param(hash(token)).query(Stored.class).optional()
                .orElseThrow(TokenService::badRefresh);
        if (stored.spent()) {
            // Two holders of one token: one of them stole it. Neither may continue.
            revokeFamily(stored.familyId());
            throw badRefresh();
        }
        var user = jdbc.sql("select " + USER_COLUMNS + " from platform.app_user where id = ?")
                .param(stored.userId()).query(User.class).single();
        if (!stored.usable() || !user.active()) {
            throw badRefresh();
        }
        jdbc.sql("update platform.refresh_token set spent_at = now() where token_hash = ?").param(hash(token)).update();
        return issue(user, stored.familyId());
    }

    @Transactional
    void logout(String token) {
        jdbc.sql("select family_id from platform.refresh_token where token_hash = ?")
                .param(hash(token)).query(UUID.class).optional().ifPresent(this::revokeFamily);
    }

    private void revokeFamily(UUID family) {
        jdbc.sql("update platform.refresh_token set revoked = true where family_id = ?").param(family).update();
    }

    private TokenResponse issue(User user, UUID family) {
        Instant now = Instant.now();
        var permissions = jdbc.sql("select permission from platform.role_permission where role_code = ? order by 1")
                .param(user.roleCode()).query(String.class).list();
        var claims = JwtClaimsSet.builder()
                .issuer(JwtKeys.ISSUER).subject(user.loginId()).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(properties.accessTtl()))
                .claim("tenant", TenantContext.current())
                .claim("name", user.displayName())
                .claim("permissions", permissions)
                .build();
        String access = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).build(), claims)).getTokenValue();

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        jdbc.sql("insert into platform.refresh_token (token_hash, family_id, user_id, expires_at) values (?, ?, ?, ?)")
                .params(hash(refresh), family, user.id(), OffsetDateTime.ofInstant(now.plus(properties.refreshTtl()), ZoneOffset.UTC))
                .update();
        return new TokenResponse(access, properties.accessTtl().toSeconds(), refresh, user.displayName());
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Problem badCredentials() {
        return Problem.unauthorized("badCredentials", "company, login id or password is wrong, or the login is locked");
    }

    private static Problem badRefresh() {
        return Problem.unauthorized("badRefreshToken", "the refresh token is unknown, spent, revoked or expired");
    }
}
