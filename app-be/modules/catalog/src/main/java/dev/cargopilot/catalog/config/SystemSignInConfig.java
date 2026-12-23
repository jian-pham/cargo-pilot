package dev.cargopilot.catalog.config;

import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.catalog.entity.SystemRefreshToken;
import dev.cargopilot.catalog.repository.SystemAccountRepository;
import dev.cargopilot.catalog.repository.SystemRefreshTokenRepository;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.platform.api.RevocationService;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration(proxyBeanMethods = false)
class SystemSignInConfig {
    /** @param refreshTtl a system administrator who does nothing for this long signs in again */
    @ConfigurationProperties("cargopilot.catalog.sign-in")
    record SystemSignInProperties(Duration refreshTtl) {}

    @Bean
    SignIn<SystemAccount, SystemRefreshToken> systemSignIn(SystemAccountRepository accounts, SystemRefreshTokenRepository tokens,
            RevocationService revocations, PasswordEncoder passwords, AuditorAware<String> auditor, SystemSignInProperties properties) {
        return new SignIn<>(accounts, tokens, SystemRefreshToken::new, revocations::revoke, passwords, auditor, properties.refreshTtl());
    }
}
