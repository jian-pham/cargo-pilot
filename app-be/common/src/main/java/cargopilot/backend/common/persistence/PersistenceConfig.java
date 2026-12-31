package cargopilot.backend.common.persistence;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.auditing.DateTimeProvider;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

@Configuration
@EnableJpaAuditing(dateTimeProviderRef = "auditClock")
class PersistenceConfig {
    /** Work without a signed-in user, such as signing in itself or a scheduled job, is recorded under this name. */
    private static final String SYSTEM = "system";

    /** Whole milliseconds, as an epoch has, so what a caller got and what is stored are the same number. */
    @Bean
    DateTimeProvider auditClock() {
        return () -> Optional.of(Instant.now().truncatedTo(ChronoUnit.MILLIS));
    }

    @Bean
    AuditorAware<String> auditor() {
        return () -> Optional.of(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken user
                ? user.getName() : SYSTEM);
    }
}
