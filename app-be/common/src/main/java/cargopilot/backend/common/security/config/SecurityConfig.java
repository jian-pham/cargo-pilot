package cargopilot.backend.common.security.config;

import cargopilot.backend.common.error.ApiErrors;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.history.Callers;
import cargopilot.backend.common.security.AccessRule;
import cargopilot.backend.common.security.AccessRules;
import cargopilot.backend.common.security.JwtKeys;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.security.TokenClaims;
import cargopilot.backend.common.security.adapter.web.TenantFilter;
import cargopilot.backend.common.security.port.PermissionLookup;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.web.servlet.HandlerExceptionResolver;

/** Who may call what. TokenConfig checks the access tokens, and TenantFilter asks the company in between. */
@Configuration
class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, ApiErrors errors, AccessRules rules, PackageCheck packages, Callers callers,
            ObjectProvider<PermissionLookup> users, @Qualifier("handlerExceptionResolver") HandlerExceptionResolver failures) throws Exception {
        return http
                // Callers prove themselves with a header, never a cookie, so there is nothing to forge.
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> authorize(a, rules, packages))
                .exceptionHandling(e -> e.accessDeniedHandler((req, res, denied) -> refuse(errors, req, res, denied)))
                .oauth2ResourceServer(o -> o
                        // The token gives no rights, whatever it says.
                        .jwt(j -> j.jwtAuthenticationConverter(jwt -> new JwtAuthenticationToken(jwt, List.of())))
                        .authenticationEntryPoint((req, res, e) ->
                                errors.write(req, res, CommonError.UNAUTHENTICATED, "a valid access token is required")))
                .addFilterAfter(new TenantFilter(callers, users, packages, errors, failures), BearerTokenAuthenticationFilter.class)
                .build();
    }

    private static void authorize(AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry apis, AccessRules rules, PackageCheck packages) {
        // The container's own pass to print an error that was already decided.
        apis.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
        apis.requestMatchers("/actuator/health/**").permitAll();
        for (AccessRule rule : rules.rules()) {
            var api = apis.requestMatchers(rule.method(), rule.path());
            if (rule.isPublic()) {
                api.permitAll();
            } else if (rule.isSystem()) {
                api.access(tokenFor(JwtKeys.SYSTEM_AUDIENCE));
            } else if (rule.isSignedIn()) {
                api.access(AuthorizationManagers.allOf(tokenFor(JwtKeys.AUDIENCE), inPackage(packages, rule)));
            } else {
                api.access(AuthorizationManagers.allOf(tokenFor(JwtKeys.AUDIENCE), inPackage(packages, rule),
                        AuthorityAuthorizationManager.hasAnyAuthority(rule.access().toArray(String[]::new))));
            }
        }
        apis.anyRequest().denyAll();
    }

    private static void refuse(ApiErrors errors, HttpServletRequest request, HttpServletResponse response, AccessDeniedException denied) throws IOException {
        if (denied instanceof PackageCheck.RefusedException refused) {
            errors.write(request, response, refused.error(), refused.getMessage());
        } else {
            errors.write(request, response, CommonError.FORBIDDEN, "the permission is missing");
        }
    }

    /** A token of the other kind is no valid token here, so it is answered like one, as the gateway does. */
    private static AuthorizationManager<RequestAuthorizationContext> tokenFor(String audience) {
        return (authentication, request) -> {
            if (!(authentication.get() instanceof JwtAuthenticationToken token)) {
                return new AuthorizationDecision(false);
            }
            if (!token.getToken().getAudience().equals(List.of(audience))) {
                throw new InvalidBearerTokenException("the token is for " + token.getToken().getAudience());
            }
            return new AuthorizationDecision(true);
        };
    }

    /** After the token and before the permission: what the company has not bought, no role can give. */
    private static AuthorizationManager<RequestAuthorizationContext> inPackage(PackageCheck packages, AccessRule rule) {
        return (authentication, request) -> {
            packages.require(((JwtAuthenticationToken) authentication.get()).getToken().getClaimAsString(TokenClaims.TENANT), rule);
            return new AuthorizationDecision(true);
        };
    }
}
