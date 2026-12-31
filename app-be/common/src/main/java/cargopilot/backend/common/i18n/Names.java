package cargopilot.backend.common.i18n;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/** A name that is kept as one main name, and by language where another is known (ADR 0028). */
public final class Names {
    private static final int MOST_LETTERS = 100;

    private Names() {}

    /**
     * The main name when nobody wrote one in the language of the reader.
     *
     * @param locale of a request, which is always one of {@link Languages}
     * @param names by the code of the language, such as vi
     */
    public static String in(Locale locale, String name, Map<String, String> names) {
        return names.getOrDefault(locale.getLanguage(), name);
    }

    /**
     * The names to store in place of those that an entry has. Checked here and not by annotations, so that a wrong one is reported at
     * the field, whichever language it is.
     *
     * @param field where a refusal is shown
     * @param had by language, as the entry has them now. One of a language that is not supported any more, or was never, can be neither
     *     seen nor changed on a screen. It therefore stays, sent or not, until the entry itself goes back or is deleted
     */
    public static Map<String, String> checked(String field, Map<String, String> sent, Map<String, String> had, Languages languages) {
        return checked(field, sent, had, languages, MOST_LETTERS);
    }

    /** The same for a text that is no name. */
    public static Map<String, String> checked(String field, Map<String, String> sent, Map<String, String> had, Languages languages, int most) {
        var clean = new TreeMap<String, String>();
        sent.forEach((language, text) -> {
            String name = TextCleaner.clean(text);
            if (name == null || name.length() > most) {
                throw Problem.field(field, FieldError.INVALID);
            }
            if (!languages.supports(language) && !name.equals(had.get(language))) {
                throw Problem.field(field, SupportedLanguage.class.getSimpleName());
            }
            clean.put(language, name);
        });
        had.entrySet().stream().filter(name -> !languages.supports(name.getKey())).forEach(name -> clean.put(name.getKey(), name.getValue()));
        return clean;
    }
}
