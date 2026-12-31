package cargopilot.backend.common.error;

import cargopilot.backend.common.i18n.Names;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** What is wrong with one field. {@code code} is the name of the broken constraint, such as NotBlank. */
public record FieldError(String name, String code, List<Object> values, Said said) {
    /** A text that somebody typed, in place of the one of the code. */
    record Said(String text, Map<String, String> texts) {
        String in(Locale locale) {
            return Names.in(locale, text, texts);
        }
    }

    /** For a value of the wrong type, or a constraint without a text of its own. */
    public static final String INVALID = "invalid";
    /** Something else has this value already. */
    public static final String IN_USE = "inUse";
    /** Of a row in a whole table: somebody else changed it first. */
    public static final String STALE = "staleVersion";
    public static final String MISSING = "NotNull";

    public static FieldError of(String name, String code, Object... values) {
        return new FieldError(name, code, List.of(values), null);
    }

    public static FieldError said(String name, String code, String text, Map<String, String> texts) {
        return new FieldError(name, code, List.of(), new Said(text, texts));
    }

    /** The same, said of one row of a whole table: {@code changed[3].name}. */
    public FieldError inRow(String row) {
        return new FieldError(row + "." + name, code, values, said);
    }

    String messageKey() {
        return "field." + code;
    }
}
