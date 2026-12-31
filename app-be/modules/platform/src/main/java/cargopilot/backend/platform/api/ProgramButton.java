package cargopilot.backend.platform.api;

/** One thing that can be allowed on a program. {@code code} is the permission, such as partner:write. */
public record ProgramButton(String program, String code) {
    /** Opening the screen. Any other button of a screen includes it. */
    private static final String READ = ":read";

    /** The code of the button that opens the screen of this one. */
    public static String openingOf(String code) {
        return code.substring(0, code.indexOf(':')) + READ;
    }
}
