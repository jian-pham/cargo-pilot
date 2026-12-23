package dev.cargopilot.platform.config;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.security.PublicPaths;
import dev.cargopilot.common.tenancy.ModuleSchema;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/** Users, roles, sign-in and the menu. The only module that issues tokens. */
@Configuration
class PlatformModule {
    @Bean
    ModuleSchema platformSchema() {
        return new ModuleSchema("platform");
    }

    @Bean
    PublicPaths authPaths() {
        return new PublicPaths(List.of("/api/auth/login", "/api/auth/refresh", "/api/auth/logout"));
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    JwtEncoder jwtEncoder(JwtKeys keys) {
        var key = new RSAKey.Builder(keys.publicKey()).privateKey(keys.privateKey()).build();
        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(key)));
    }
}
