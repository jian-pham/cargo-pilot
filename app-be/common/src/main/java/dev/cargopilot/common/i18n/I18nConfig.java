package dev.cargopilot.common.i18n;

import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/** The two beans have the names Spring looks for, so its own parts use them as well. */
@Configuration
class I18nConfig {
    @Bean
    MessageSource messageSource() {
        return new ModuleMessageSource();
    }

    /** The best language of Accept-Language that we have. */
    @Bean
    LocaleResolver localeResolver() {
        var resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(Language.locales());
        resolver.setDefaultLocale(Language.DEFAULT.locale());
        return resolver;
    }
}
