package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.security.TokenClaims;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.config.TokenProperties;
import dev.cargopilot.platform.dto.TokenResponse;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.entity.RefreshToken;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.RefreshTokenRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import dev.cargopilot.platform.service.SessionService;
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

@Service
@Transactional(propagation = Propagation.MANDATORY)
class SessionServiceImpl implements SessionService {
    private final RefreshTokenRepository tokens;
    private final RoleRepository roles;
    private final OfficeRepository offices;
    private final JwtEncoder encoder;
    private final TokenProperties properties;
    private final AuditorAware<String> auditor;
    private final SecureRandom random = new SecureRandom();

    SessionServiceImpl(RefreshTokenRepository tokens, RoleRepository roles, OfficeRepository offices, JwtEncoder encoder,
            TokenProperties properties, AuditorAware<String> auditor) {
        this.tokens = tokens;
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
        return tokens.findForUpdate(hash(refreshToken));
    }

    @Override
    public TokenResponse renew(RefreshToken claimed) {
        claimed.spend();
        return issue(claimed.getUser(), claimed.getFamilyId());
    }

    @Override
    public void revoke(UUID family) {
        tokens.revokeFamily(family, auditor.getCurrentAuditor().orElseThrow());
    }

    @Override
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
        var office = offices.findByCode(user.getOfficeCode()).orElseThrow();
        var claims = JwtClaimsSet.builder()
                .issuer(JwtKeys.ISSUER).subject(user.getLoginId()).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(properties.accessTtl()))
                .claim(TokenClaims.TENANT, TenantContext.current())
                .claim(TokenClaims.NAME, user.getDisplayName())
                .claim(TokenClaims.OFFICE, office.getCode())
                .claim(TokenClaims.TIME_ZONE, office.getTimeZone().getId())
                .claim(TokenClaims.PERMISSIONS, roles.findPermissions(user.getRoleCode()))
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
