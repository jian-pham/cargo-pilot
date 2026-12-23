package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.security.TokenClaims;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.config.TokenProperties;
import dev.cargopilot.platform.dto.TokenResponse;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.entity.RefreshToken;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.RefreshTokenRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import dev.cargopilot.platform.service.RevocationService;
import dev.cargopilot.platform.service.SessionService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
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

@Service
// A revocation in the database stays although the call is refused, hence noRollbackFor.
@Transactional(propagation = Propagation.MANDATORY, noRollbackFor = Problem.class)
class SessionServiceImpl implements SessionService {
    /** The only program that signs people in today, as client_id. */
    private static final String CLIENT = "cargopilot-web";

    private final RefreshTokenRepository tokens;
    private final AppUserRepository users;
    private final RevocationService revocations;
    private final RoleRepository roles;
    private final OfficeRepository offices;
    private final JwtEncoder encoder;
    private final TokenProperties properties;
    private final AuditorAware<String> auditor;
    private final SecureRandom random = new SecureRandom();

    SessionServiceImpl(RefreshTokenRepository tokens, AppUserRepository users, RevocationService revocations, RoleRepository roles,
            OfficeRepository offices, JwtEncoder encoder, TokenProperties properties, AuditorAware<String> auditor) {
        this.tokens = tokens;
        this.users = users;
        this.revocations = revocations;
        this.roles = roles;
        this.offices = offices;
        this.encoder = encoder;
        this.properties = properties;
        this.auditor = auditor;
    }

    @Override
    public TokenResponse open(AppUser user) {
        return issue(user, UUID.randomUUID());
    }

    @Override
    public Optional<RefreshToken> claim(String refreshToken) {
        String hash = hash(refreshToken);
        return tokens.findOwner(hash).flatMap(users::findForUpdate).flatMap(user -> tokens.findForUpdate(hash));
    }

    @Override
    public TokenResponse renew(RefreshToken claimed) {
        claimed.spend();
        return issue(claimed.getUser(), claimed.getFamilyId());
    }

    @Override
    public void revoke(UUID family) {
        tokens.revokeFamily(family, auditor.getCurrentAuditor().orElseThrow());
        revocations.revoke(List.of(family));
    }

    @Override
    public void revokeAllOf(AppUser user) {
        users.findForUpdate(user.getId()).orElseThrow();
        tokens.revokeFamiliesOf(user.getId(), auditor.getCurrentAuditor().orElseThrow());
        revocations.revoke(tokens.findFamiliesOf(user.getId()));
    }

    private TokenResponse issue(AppUser user, UUID family) {
        Instant now = Instant.now();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.save(new RefreshToken(hash(refresh), family, user, now.plus(properties.refreshTtl())));
        return new TokenResponse(accessToken(user, family, now), properties.accessTtl().toSeconds(), refresh, user.getDisplayName());
    }

    private String accessToken(AppUser user, UUID session, Instant now) {
        var office = offices.findByCode(user.getOfficeCode()).orElseThrow();
        var claims = JwtClaimsSet.builder()
                .issuer(JwtKeys.ISSUER).audience(List.of(JwtKeys.AUDIENCE)).subject(user.getLoginId()).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(properties.accessTtl()))
                .claim(TokenClaims.CLIENT, CLIENT)
                .claim(TokenClaims.TENANT, TenantContext.current())
                .claim(TokenClaims.SESSION, session.toString())
                .claim(TokenClaims.NAME, user.getDisplayName())
                .claim(TokenClaims.OFFICE, office.getCode())
                .claim(TokenClaims.TIME_ZONE, office.getTimeZone().getId())
                .claim(TokenClaims.PERMISSIONS, roles.findPermissions(user.getRoleCode()))
                .build();
        // The encoder has one key and adds its kid.
        var header = JwsHeader.with(SignatureAlgorithm.RS256).type(JwtKeys.TOKEN_TYPE).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
