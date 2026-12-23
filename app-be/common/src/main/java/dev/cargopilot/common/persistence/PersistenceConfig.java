package dev.cargopilot.common.persistence;

import java.util.Optional;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

@Configuration
@EnableJpaAuditing
class PersistenceConfig {
    /** Work without a signed-in user, such as signing in itself or a scheduled job, is recorded under this name. */
    private static final String SYSTEM = "system";

    @Bean
    AuditorAware<String> auditor() {
        return () -> Optional.of(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken user
                ? user.getName() : SYSTEM);
    }
}
