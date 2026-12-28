package dev.cargopilot.common.i18n.config;

import dev.cargopilot.common.i18n.Language;
import dev.cargopilot.common.i18n.Languages;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/** The two beans have the names Spring looks for, so its own parts use them as well. */
@Configuration
@EnableConfigurationProperties(Languages.class)
class I18nConfig {
    @Bean
    MessageSource messageSource(Languages languages) {
        return new ModuleMessageSource(languages);
    }

    /** The best language of Accept-Language that we have. */
    @Bean
    LocaleResolver localeResolver(Languages languages) {
        var resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(languages.locales());
        resolver.setDefaultLocale(languages.defaultLanguage().locale());
        return resolver;
    }
}
