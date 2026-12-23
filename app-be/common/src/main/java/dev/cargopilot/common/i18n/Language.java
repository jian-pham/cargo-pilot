package dev.cargopilot.common.i18n;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/** The languages users can read. A new one needs a constant here and a directory of messages. */
public enum Language {
    ENGLISH("en"),
    VIETNAMESE("vi");

    public static final Language DEFAULT = ENGLISH;

    private final Locale locale;

    Language(String tag) {
        this.locale = Locale.of(tag);
    }

    public Locale locale() {
        return locale;
    }

    public String tag() {
        return locale.getLanguage();
    }

    /** A region does not matter: vi-VN reads vi. A language we do not have reads the default. */
    public static Language of(Locale locale) {
        return Arrays.stream(values()).filter(l -> l.tag().equals(locale.getLanguage())).findFirst().orElse(DEFAULT);
    }

    static List<Locale> locales() {
        return Arrays.stream(values()).map(Language::locale).toList();
    }
}
