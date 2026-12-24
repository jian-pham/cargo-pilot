package dev.cargopilot.common.i18n;

import java.util.Locale;
import java.util.Map;

/** A name that is kept as one main name, and by language where another is known (ADR 0028). */
public final class Names {
    private Names() {}

    /**
     * The main name when nobody wrote one in the language of the reader.
     *
     * @param names by the tag of the language, such as vi. Also of languages that the application does not have yet
     */
    public static String in(Locale locale, String name, Map<String, String> names) {
        return names.getOrDefault(Language.of(locale).tag(), name);
    }
}
