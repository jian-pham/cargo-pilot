package dev.cargopilot.common.i18n;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The only list of languages (ADR 0029). Each needs a directory of messages, or the application does not start.
 *
 * @param defaultCode the one for a reader whose language is not here
 * @param supported in the order in which they are offered
 */
@ConfigurationProperties("cargopilot.languages")
public record Languages(String defaultCode, List<Language> supported) {
    public Languages {
        supported = supported == null ? List.of() : List.copyOf(supported);
        var codes = new HashSet<String>();
        for (Language language : supported) {
            if (!codes.add(language.code())) {
                throw new IllegalStateException("cargopilot.languages: " + language.code() + " is there twice");
            }
        }
        if (!codes.contains(defaultCode)) {
            throw new IllegalStateException("cargopilot.languages: the default " + defaultCode + " is not one of " + codes);
        }
    }

    public boolean supports(String code) {
        return find(code).isPresent();
    }

    public Language defaultLanguage() {
        return find(defaultCode).orElseThrow();
    }

    /** A region does not matter: vi-VN reads vi. A language we do not have reads the default. */
    public Language of(Locale locale) {
        return find(locale.getLanguage()).orElseGet(this::defaultLanguage);
    }

    public List<Locale> locales() {
        return supported.stream().map(Language::locale).toList();
    }

    private Optional<Language> find(String code) {
        return supported.stream().filter(language -> language.code().equals(code)).findFirst();
    }
}
