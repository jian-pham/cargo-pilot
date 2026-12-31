package cargopilot.backend.common.mapping;

/**
 * Text as it is stored: no blanks around it, and null when nothing is left. A mapper that lists this in
 * {@code uses} applies it to every text field. Never use it for a password, where blanks count.
 */
public final class TextCleaner {
    private TextCleaner() {}

    public static String clean(String text) {
        if (text == null) {
            return null;
        }
        // trim, not strip: @NotBlank uses trim, so a required text it accepted never becomes null here.
        String trimmed = text.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
