package cargopilot.backend.common.i18n;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Stream;

/** The countries of ISO 3166, by their two letters. */
public final class Countries {
    private static final Set<String> CODES = Set.of(Locale.getISOCountries());

    private Countries() {}

    public static boolean exists(String code) {
        return CODES.contains(code);
    }

    /** Those whose name in this language contains the text. Capitals and accents do not matter. No text finds none. */
    public static List<String> named(String text, Locale language) {
        String wanted = plain(text);
        return wanted.isBlank() ? List.of()
                : CODES.stream().filter(code -> Stream.of(language, Locale.ENGLISH).anyMatch(in -> plain(Locale.of("", code).getDisplayCountry(in)).contains(wanted))).toList();
    }

    private static String plain(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).replace('\u0111', 'd').strip();
    }
}
