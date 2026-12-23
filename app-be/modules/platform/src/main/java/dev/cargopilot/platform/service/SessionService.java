package dev.cargopilot.platform.service;

import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.config.TokenProperties;
import dev.cargopilot.platform.dto.TokenResponse;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.entity.RefreshToken;
import dev.cargopilot.platform.repository.RefreshTokenRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.AuditorAware;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * The only place that issues tokens and ends sessions. A session is a refresh token family. It decides nothing
 * about who may sign in: AuthService does, in whose transaction this always runs.
 */
@Service
@Transactional(propagation = Propagation.MANDATORY)
class SessionService {
    private final RefreshTokenRepository tokens;
    private final RoleRepository roles;
    private final JwtEncoder encoder;
    private final TokenProperties properties;
    private final AuditorAware<String> auditor;
    private final SecureRandom random = new SecureRandom();

    SessionService(RefreshTokenRepository tokens, RoleRepository roles, JwtEncoder encoder, TokenProperties properties, AuditorAware<String> auditor) {
        this.tokens = tokens;
        this.roles = roles;
        this.encoder = encoder;
        this.properties = properties;
        this.auditor = auditor;
    }

    public TokenResponse open(AppUser user) {
        return issue(user, UUID.randomUUID());
    }

    /** The stored token, locked until the transaction ends. */
    public Optional<RefreshToken> claim(String refreshToken) {
        return tokens.findForUpdate(hash(refreshToken));
    }

    /** Spends a claimed token and issues the next one of its session. */
    public TokenResponse renew(RefreshToken claimed) {
        claimed.spend();
        return issue(claimed.getUser(), claimed.getFamilyId());
    }

    public void revoke(UUID family) {
        tokens.revokeFamily(family, auditor.getCurrentAuditor().orElseThrow());
    }

    public void revokeSessionOf(String refreshToken) {
        tokens.findByTokenHash(hash(refreshToken)).map(RefreshToken::getFamilyId).ifPresent(this::revoke);
    }

    private TokenResponse issue(AppUser user, UUID family) {
        Instant now = Instant.now();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.save(new RefreshToken(hash(refresh), family, user, now.plus(properties.refreshTtl())));
        return new TokenResponse(accessToken(user, now), properties.accessTtl().toSeconds(), refresh, user.getDisplayName());
    }

    private String accessToken(AppUser user, Instant now) {
        var claims = JwtClaimsSet.builder()
                .issuer(JwtKeys.ISSUER).subject(user.getLoginId()).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(properties.accessTtl()))
                .claim("tenant", TenantContext.current())
                .claim("name", user.getDisplayName())
                .claim("permissions", roles.findPermissions(user.getRoleCode()))
                .build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).build(), claims)).getTokenValue();
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
