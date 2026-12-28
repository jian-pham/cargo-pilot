package dev.cargopilot.platform.config;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import dev.cargopilot.common.history.port.ScreenCodes;
import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.tenancy.ModuleSchema;
import dev.cargopilot.platform.api.PageDeclarations;
import dev.cargopilot.platform.api.RevocationService;
import dev.cargopilot.platform.application.port.out.AppUserStore;
import dev.cargopilot.platform.application.port.out.DeclarationSource;
import dev.cargopilot.platform.application.port.out.ProgramStore;
import dev.cargopilot.platform.application.port.out.RefreshTokenStore;
import dev.cargopilot.platform.domain.model.AppUser;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import dev.cargopilot.platform.domain.model.RefreshToken;
import dev.cargopilot.platform.domain.model.SettingDeclarations;
import io.lettuce.core.resource.Delay;
import java.time.Duration;
import org.springframework.boot.data.redis.autoconfigure.ClientResourcesBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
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
    SignIn<AppUser, RefreshToken> userSignIn(AppUserStore users, RefreshTokenStore tokens, RevocationService revocations,
            PasswordEncoder passwords, AuditorAware<String> auditor, TokenProperties properties) {
        return new SignIn<>(users, tokens, RefreshToken::new, revocations::revoke, passwords, auditor, properties.refreshTtl());
    }

    /** The history keeps the screen of a call only when there is such a screen. */
    @Bean
    ScreenCodes screenCodes(ProgramStore programs) {
        return programs::existsByCode;
    }

    @Bean
    SettingDeclarations settingDeclarations(DeclarationSource declared) {
        return declared.settings();
    }

    @Bean
    ChoiceListDeclarations choiceListDeclarations(DeclarationSource declared) {
        return declared.choiceLists();
    }

    @Bean
    PageDeclarations pageDeclarations(DeclarationSource declared) {
        return declared.pages();
    }

    @Bean
    JwtEncoder jwtEncoder(JwtKeys keys) {
        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(keys.signingKey())));
    }

    /** The default waits longer and longer, up to 30 seconds, so after an outage of Redis nobody could be signed out for as long. */
    @Bean
    ClientResourcesBuilderCustomizer reconnectSoon() {
        return resources -> resources.reconnectDelay(Delay.constant(Duration.ofMillis(500)));
    }
}
