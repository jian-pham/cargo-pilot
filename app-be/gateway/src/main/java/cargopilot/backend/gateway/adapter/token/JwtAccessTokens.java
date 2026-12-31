package cargopilot.backend.gateway.adapter.token;

import cargopilot.backend.gateway.application.port.out.AccessTokens;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

@Component
class JwtAccessTokens implements AccessTokens {
    private final JwtDecoder decoder;

    JwtAccessTokens(JwtDecoder decoder) {
        this.decoder = decoder;
    }

    @Override
    public Token read(String token) {
        try {
            var jwt = decoder.decode(token);
            return new Token(jwt.getAudience(), jwt.getClaimAsString("tenant"), jwt.getSubject(), jwt.getClaimAsString("sid"));
        } catch (BadJwtException e) {
            throw new Refused(e.getMessage(), e);
        } catch (JwtException e) {
            throw new KeysMissing(e);
        }
    }
}
