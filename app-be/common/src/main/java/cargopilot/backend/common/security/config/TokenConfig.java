package cargopilot.backend.common.security.config;

import cargopilot.backend.common.security.JwtKeys;
import cargopilot.backend.common.security.TokenClaims;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.DefaultJOSEObjectTypeVerifier;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/** Checks access tokens, for which the public keys are enough. */
@Configuration
class TokenConfig {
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
