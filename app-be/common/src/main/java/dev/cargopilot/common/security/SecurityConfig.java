package dev.cargopilot.common.security;

import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.TenantProperties;
import dev.cargopilot.common.web.ApiError;
import dev.cargopilot.common.web.RequestLogFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/** Checks access tokens. Needs the public key only, so a module split into its own service takes this along unchanged. */
@Configuration
class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, JsonMapper json, AccessRules rules) throws Exception {
        var authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("permissions");
        authorities.setAuthorityPrefix("");
        var converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return http
                // Callers prove themselves with a header, never a cookie, so there is nothing to forge.
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> {
                    // The container's own pass to print an error that was already decided.
                    a.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
                    a.requestMatchers("/actuator/health/**").permitAll();
                    for (AccessRule rule : rules.rules()) {
                        var api = a.requestMatchers(rule.method(), rule.path());
                        if (rule.isPublic()) {
                            api.permitAll();
                        } else if (rule.isSignedIn()) {
                            api.authenticated();
                        } else {
                            api.hasAnyAuthority(rule.access().toArray(String[]::new));
                        }
                    }
                    a.anyRequest().denyAll();
                })
                .exceptionHandling(e -> e.accessDeniedHandler((req, res, denied) ->
                        write(res, json, ApiError.of(403, "forbidden", "the permission is missing"))))
                .oauth2ResourceServer(o -> o
                        .jwt(j -> j.jwtAuthenticationConverter(converter))
                        .authenticationEntryPoint((req, res, e) ->
                                write(res, json, ApiError.of(401, "unauthenticated", "a valid access token is required"))))
                .addFilterAfter(new TenantFilter(), BearerTokenAuthenticationFilter.class)
                .build();
    }

    private static void write(HttpServletResponse res, JsonMapper json, ApiError error) throws IOException {
        res.setStatus(error.status());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.getOutputStream().write(json.writeValueAsBytes(error));
    }

    /** The signed token is the only source of the company: a caller cannot name another one. */
    private static class TenantFilter extends OncePerRequestFilter {
        @Override
        protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                throws ServletException, IOException {
            if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken token)) {
                chain.doFilter(req, res);
                return;
            }
            String tenant = token.getToken().getClaimAsString("tenant");
            RequestLogFilter.identify(tenant, token.getName());
            try {
                TenantContext.call(tenant, () -> {
                    try {
                        chain.doFilter(req, res);
                    } catch (IOException e) {
                        throw new UncheckedIOException(e);
                    } catch (ServletException e) {
                        throw new WrappedServletException(e);
                    }
                    return null;
                });
            } catch (UncheckedIOException e) {
                throw e.getCause();
            } catch (WrappedServletException e) {
                throw e.cause;
            }
        }
    }

    private static class WrappedServletException extends RuntimeException {
        private final ServletException cause;

        WrappedServletException(ServletException cause) {
            super(cause);
            this.cause = cause;
        }
    }

    @Bean
    JwtDecoder jwtDecoder(JwtKeys keys, TenantProperties tenants) {
        var decoder = NimbusJwtDecoder.withPublicKey(keys.publicKey()).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<Jwt>(
                JwtValidators.createDefaultWithIssuer(JwtKeys.ISSUER),
                jwt -> tenants.tenants().containsKey(String.valueOf(jwt.getClaimAsString("tenant")))
                        ? OAuth2TokenValidatorResult.success()
                        : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "unknown tenant", null))));
        return decoder;
    }
}
