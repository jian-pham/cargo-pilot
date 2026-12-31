package cargopilot.backend.common.i18n;

import java.util.Locale;

/**
 * A language that users can read. {@link Languages} has all of them.
 *
 * @param code two small letters, such as vi
 * @param name in the language itself, so that its speakers find it
 */
public record Language(String code, String name) {
    public Language {
        if (code == null || !code.matches("[a-z]{2}") || name == null || name.isBlank()) {
            throw new IllegalStateException("cargopilot.languages: a language needs a code of two small letters and a name: " + code + ", " + name);
        }
    }

    public Locale locale() {
        return Locale.of(code);
    }
}
