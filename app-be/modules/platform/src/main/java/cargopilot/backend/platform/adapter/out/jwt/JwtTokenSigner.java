package cargopilot.backend.platform.adapter.out.jwt;

import cargopilot.backend.common.security.JwtKeys;
import cargopilot.backend.common.security.TokenClaims;
import cargopilot.backend.platform.api.AccessToken;
import cargopilot.backend.platform.application.port.out.TokenSigner;
import cargopilot.backend.platform.config.TokenProperties;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

@Component
class JwtTokenSigner implements TokenSigner {
    /** The only program that signs people in today, as client_id. */
    private static final String CLIENT = "cargopilot-web";

    private final JwtEncoder encoder;
    private final TokenProperties properties;

    JwtTokenSigner(JwtEncoder encoder, TokenProperties properties) {
        this.encoder = encoder;
        this.properties = properties;
    }

    @Override
    public AccessToken sign(String audience, String loginId, String displayName, UUID session, Map<String, String> claims) {
        Instant now = Instant.now();
        var all = JwtClaimsSet.builder()
                .issuer(JwtKeys.ISSUER).audience(List.of(audience)).subject(loginId).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(properties.accessTtl()))
                .claim(TokenClaims.CLIENT, CLIENT)
                .claim(TokenClaims.SESSION, session.toString())
                .claim(TokenClaims.NAME, displayName);
        claims.forEach(all::claim);
        // The encoder has one key and adds its kid.
        var header = JwsHeader.with(SignatureAlgorithm.RS256).type(JwtKeys.TOKEN_TYPE).build();
        return new AccessToken(encoder.encode(JwtEncoderParameters.from(header, all.build())).getTokenValue(), properties.accessTtl().toSeconds());
    }
}
