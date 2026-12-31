package cargopilot.backend.catalog.config;

import cargopilot.backend.catalog.application.port.out.SystemAccountStore;
import cargopilot.backend.catalog.application.port.out.SystemRefreshTokenStore;
import cargopilot.backend.catalog.domain.model.SystemAccount;
import cargopilot.backend.catalog.domain.model.SystemRefreshToken;
import cargopilot.backend.common.signin.SignIn;
import cargopilot.backend.platform.api.RevocationService;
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
    SignIn<SystemAccount, SystemRefreshToken> systemSignIn(SystemAccountStore accounts, SystemRefreshTokenStore tokens,
            RevocationService revocations, PasswordEncoder passwords, AuditorAware<String> auditor, SystemSignInProperties properties) {
        return new SignIn<>(accounts, tokens, SystemRefreshToken::new, revocations::revoke, passwords, auditor, properties.refreshTtl());
    }
}
