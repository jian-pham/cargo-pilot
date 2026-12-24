package dev.cargopilot.common.settings;

/** What the current company set for a screen. The module platform answers; here because every module asks (02-design/settings.md). */
@FunctionalInterface
public interface CompanySettings {
    /**
     * @param screen its code
     * @param name as a settings file declares it for this screen
     */
    int number(String screen, String name);

    /** How many rows a list shows on one page. */
    default int pageSize(String screen) {
        return number(screen, "page-size");
    }
}
