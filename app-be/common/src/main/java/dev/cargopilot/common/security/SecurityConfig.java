package dev.cargopilot.common.security;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.DefaultJOSEObjectTypeVerifier;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import dev.cargopilot.common.error.ApiErrors;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.history.Callers;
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
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.web.filter.OncePerRequestFilter;

/** Checks access tokens. Needs the public keys only, so a module split into its own service takes this along unchanged. */
@Configuration
class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, ApiErrors errors, AccessRules rules, PackageCheck packages, Callers callers) throws Exception {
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
                        } else if (rule.isSystem()) {
                            api.access(tokenFor(JwtKeys.SYSTEM_AUDIENCE));
                        } else if (rule.isSignedIn()) {
                            api.access(AuthorizationManagers.allOf(tokenFor(JwtKeys.AUDIENCE), inPackage(packages, rule)));
                        } else {
                            api.access(AuthorizationManagers.allOf(tokenFor(JwtKeys.AUDIENCE), inPackage(packages, rule),
                                    AuthorityAuthorizationManager.hasAnyAuthority(rule.access().toArray(String[]::new))));
                        }
                    }
                    a.anyRequest().denyAll();
                })
                .exceptionHandling(e -> e.accessDeniedHandler((req, res, denied) -> {
                    if (denied instanceof PackageCheck.RefusedException refused) {
                        errors.write(req, res, refused.error(), refused.getMessage());
                    } else {
                        errors.write(req, res, CommonError.FORBIDDEN, "the permission is missing");
                    }
                }))
                .oauth2ResourceServer(o -> o
                        .jwt(j -> j.jwtAuthenticationConverter(converter))
                        .authenticationEntryPoint((req, res, e) ->
                                errors.write(req, res, CommonError.UNAUTHENTICATED, "a valid access token is required")))
                .addFilterAfter(new TenantFilter(callers), BearerTokenAuthenticationFilter.class)
                .build();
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

    /** The signed token is the only source of the company: a caller cannot name another one. A system administrator has none. */
    private static class TenantFilter extends OncePerRequestFilter {
        private final Callers callers;

        TenantFilter(Callers callers) {
            this.callers = callers;
        }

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
                    callers.identify(token.getToken(), req);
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
                new JwtClaimValidator<String>(TokenClaims.SESSION, session -> session != null && !session.isBlank()),
                jwt -> isOfOneKind(jwt, tenants)
                        ? OAuth2TokenValidatorResult.success()
                        : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "the audience is not ours, or the tenant is unknown or not active", null))));
        return decoder;
    }

    /** For a company's user and naming an active company, or for a system administrator and naming none. Never both. */
    private static boolean isOfOneKind(Jwt jwt, TenantRegistry tenants) {
        if (List.of(JwtKeys.SYSTEM_AUDIENCE).equals(jwt.getAudience())) {
            return !jwt.hasClaim(TokenClaims.TENANT);
        }
        return List.of(JwtKeys.AUDIENCE).equals(jwt.getAudience()) && tenants.isActive(jwt.getClaimAsString(TokenClaims.TENANT));
    }
}
