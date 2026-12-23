package dev.cargopilot.common.security;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.DefaultJOSEObjectTypeVerifier;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import dev.cargopilot.common.error.ApiErrors;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.logging.RequestLogFilter;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.TenantRegistry;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.filter.OncePerRequestFilter;

/** Checks access tokens. Needs the public keys only, so a module split into its own service takes this along unchanged. */
@Configuration
class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, ApiErrors errors, AccessRules rules) throws Exception {
        var authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName(TokenClaims.PERMISSIONS);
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
                        errors.write(req, res, CommonError.FORBIDDEN, "the permission is missing")))
                .oauth2ResourceServer(o -> o
                        .jwt(j -> j.jwtAuthenticationConverter(converter))
                        .authenticationEntryPoint((req, res, e) ->
                                errors.write(req, res, CommonError.UNAUTHENTICATED, "a valid access token is required")))
                .addFilterAfter(new TenantFilter(), BearerTokenAuthenticationFilter.class)
                .build();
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
            String tenant = token.getToken().getClaimAsString(TokenClaims.TENANT);
            RequestLogFilter.identify(tenant, token.getToken().getClaimAsString(TokenClaims.OFFICE), token.getName());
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

    /** The gateway checks the same and the revocation as well (ADR 0008). Checked again here, so that a way around it opens nothing. */
    @Bean
    JwtDecoder jwtDecoder(JwtKeys keys, TenantRegistry tenants) {
        var processor = new DefaultJWTProcessor<>();
        processor.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.RS256, new ImmutableJWKSet<>(keys.publicKeys())));
        processor.setJWSTypeVerifier(new DefaultJOSEObjectTypeVerifier<>(new JOSEObjectType(JwtKeys.TOKEN_TYPE)));
        processor.setJWTClaimsSetVerifier((claims, context) -> {}); // the validator below does it

        // No leeway, as in the gateway: a revocation lasts exactly as long as a token.
        var expiry = new JwtTimestampValidator(Duration.ZERO);
        expiry.setAllowEmptyExpiryClaim(false);
        var decoder = new NimbusJwtDecoder(processor);
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<Jwt>(
                expiry,
                new JwtIssuerValidator(JwtKeys.ISSUER),
                new JwtClaimValidator<List<String>>(JwtClaimNames.AUD, audience -> audience != null && audience.contains(JwtKeys.AUDIENCE)),
                new JwtClaimValidator<String>(TokenClaims.SESSION, session -> session != null && !session.isBlank()),
                jwt -> tenants.isActive(jwt.getClaimAsString(TokenClaims.TENANT))
                        ? OAuth2TokenValidatorResult.success()
                        : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "the tenant is unknown or not active", null))));
        return decoder;
    }
}
