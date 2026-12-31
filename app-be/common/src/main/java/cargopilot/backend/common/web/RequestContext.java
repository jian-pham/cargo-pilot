package cargopilot.backend.common.web;

import cargopilot.backend.common.security.TokenClaims;
import cargopilot.backend.common.time.UserZone;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/**
 * Who is calling, for which company, from which office, in which language. A controller asks for it as a parameter. Who
 * it is comes from the signed token, so a caller cannot claim to be someone else. Office, zone and permissions are those that the
 * company's database had when the request came. The permissions are limited to what the company has bought.
 * For a system administrator, tenant and office are null, the zone is UTC and there are no permissions.
 */
public record RequestContext(String tenant, String loginId, String displayName, String office, ZoneId zone,
        List<String> permissions, Locale locale) {
    public static RequestContext of(JwtAuthenticationToken token, Locale locale) {
        var jwt = token.getToken();
        // Spring adds authorities of its own; only ours have the form subject:action.
        var permissions = token.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                .filter(a -> a.contains(":")).sorted().toList();
        return new RequestContext(jwt.getClaimAsString(TokenClaims.TENANT), jwt.getSubject(), jwt.getClaimAsString(TokenClaims.NAME),
                jwt.getClaimAsString(TokenClaims.OFFICE), UserZone.of(jwt), permissions, locale);
    }
}
