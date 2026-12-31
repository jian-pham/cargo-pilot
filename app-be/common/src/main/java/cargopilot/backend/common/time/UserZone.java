package cargopilot.backend.common.time;

import cargopilot.backend.common.security.TokenClaims;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/** The time zone of the signed-in user's office. */
public final class UserZone {
    private UserZone() {}

    /** UTC for work without a user, such as a scheduled job, and for a system administrator, who has no office. */
    public static ZoneId current() {
        return SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken token ? of(token.getToken()) : ZoneOffset.UTC;
    }

    public static ZoneId of(Jwt token) {
        String zone = token.getClaimAsString(TokenClaims.TIME_ZONE);
        return zone == null ? ZoneOffset.UTC : ZoneId.of(zone);
    }
}
