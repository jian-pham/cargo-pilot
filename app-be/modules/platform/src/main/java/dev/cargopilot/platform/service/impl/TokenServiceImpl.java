package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.security.TokenClaims;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.api.AccessToken;
import dev.cargopilot.platform.api.SystemTokens;
import dev.cargopilot.platform.config.TokenProperties;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import dev.cargopilot.platform.service.TokenService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
class TokenServiceImpl implements TokenService, SystemTokens {
    /** The only program that signs people in today, as client_id. */
    private static final String CLIENT = "cargopilot-web";

    private final RoleRepository roles;
    private final OfficeRepository offices;
    private final JwtEncoder encoder;
    private final TokenProperties properties;

    TokenServiceImpl(RoleRepository roles, OfficeRepository offices, JwtEncoder encoder, TokenProperties properties) {
        this.roles = roles;
        this.offices = offices;
        this.encoder = encoder;
        this.properties = properties;
    }

    @Override
    public AccessToken issue(AppUser user, UUID session) {
        var office = offices.findByCode(user.getOfficeCode()).orElseThrow();
        return sign(JwtKeys.AUDIENCE, user.getLoginId(), user.getDisplayName(), session, claims -> claims
                .claim(TokenClaims.TENANT, TenantContext.current())
                .claim(TokenClaims.OFFICE, office.getCode())
                .claim(TokenClaims.TIME_ZONE, office.getTimeZone().getId())
                .claim(TokenClaims.PERMISSIONS, roles.findPermissions(user.getRoleCode())));
    }

    @Override
    public AccessToken issue(String loginId, String displayName, UUID session) {
        return sign(JwtKeys.SYSTEM_AUDIENCE, loginId, displayName, session, claims -> {});
    }

    private AccessToken sign(String audience, String loginId, String displayName, UUID session, Consumer<JwtClaimsSet.Builder> more) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .issuer(JwtKeys.ISSUER).audience(List.of(audience)).subject(loginId).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(properties.accessTtl()))
                .claim(TokenClaims.CLIENT, CLIENT)
                .claim(TokenClaims.SESSION, session.toString())
                .claim(TokenClaims.NAME, displayName);
        more.accept(claims);
        // The encoder has one key and adds its kid.
        var header = JwsHeader.with(SignatureAlgorithm.RS256).type(JwtKeys.TOKEN_TYPE).build();
        return new AccessToken(encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue(), properties.accessTtl().toSeconds());
    }
}
