package dev.cargopilot.gateway.config;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.source.JWKSourceBuilder;
import com.nimbusds.jose.proc.DefaultJOSEObjectTypeVerifier;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jose.util.DefaultResourceRetriever;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import dev.cargopilot.gateway.adapter.web.AccessFilter;
import java.net.MalformedURLException;
import java.net.URI;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

@Configuration
public class TokenConfig {
    public static final String AUDIENCE = "cargopilot-api";
    public static final String SYSTEM_AUDIENCE = "cargopilot-system";

    /** Keys are fetched at the first token, not at startup, and again when a token names a key that is not known. */
    @Bean
    JwtDecoder jwtDecoder(GatewayProperties properties) throws MalformedURLException {
        var keys = JWKSourceBuilder.<SecurityContext>create(
                        URI.create(properties.jwksUrl()).toURL(), new DefaultResourceRetriever(2000, 5000, 50 * 1024))
                .refreshAheadCache(false)
                // The limit is two fetches in 30 seconds: made-up key ids would keep a real new key out.
                .rateLimited(false)
                .build();
        // Spring's own builder for a JWKS address is tied to RestTemplate, which is marked for removal.
        var processor = new DefaultJWTProcessor<>();
        processor.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.RS256, keys));
        processor.setJWSTypeVerifier(new DefaultJOSEObjectTypeVerifier<>(new JOSEObjectType("at+jwt")));
        processor.setJWTClaimsSetVerifier((claims, context) -> {}); // the validator below does it

        // No leeway: a revocation is kept in Redis for the life of a token, and must not end before the token does.
        var expiry = new JwtTimestampValidator(Duration.ZERO);
        expiry.setAllowEmptyExpiryClaim(false);
        var decoder = new NimbusJwtDecoder(processor);
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                expiry,
                new JwtIssuerValidator("cargopilot"),
                jwt -> isOfOneKind(jwt) ? OAuth2TokenValidatorResult.success()
                        : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "the audience or the company is wrong", null)),
                present("sid")));
        return decoder;
    }

    /** A company's user names a company, a system administrator none. Which calls each may make is in AccessFilter. */
    private static boolean isOfOneKind(Jwt jwt) {
        if (List.of(SYSTEM_AUDIENCE).equals(jwt.getAudience())) {
            return !jwt.hasClaim("tenant");
        }
        return List.of(AUDIENCE).equals(jwt.getAudience()) && jwt.getClaim("tenant") instanceof String tenant && !tenant.isBlank();
    }

    private static OAuth2TokenValidator<Jwt> present(String claim) {
        return new JwtClaimValidator<>(claim, value -> value instanceof String text && !text.isBlank());
    }
}
