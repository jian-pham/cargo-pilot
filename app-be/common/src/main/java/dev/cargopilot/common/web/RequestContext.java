package dev.cargopilot.common.web;

import java.util.List;
import java.util.Locale;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/**
 * Who is calling, for which company, in which language. A controller asks for it as a parameter. Everything but
 * the language comes from the signed token, so a caller cannot claim to be someone else.
 */
public record RequestContext(String tenant, String loginId, String displayName, List<String> permissions, Locale locale) {
    public static RequestContext of(JwtAuthenticationToken token, Locale locale) {
        var jwt = token.getToken();
        // Spring adds authorities of its own; only ours have the form subject:action.
        var permissions = token.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                .filter(a -> a.contains(":")).sorted().toList();
        return new RequestContext(jwt.getClaimAsString("tenant"), jwt.getSubject(), jwt.getClaimAsString("name"), permissions, locale);
    }
}
