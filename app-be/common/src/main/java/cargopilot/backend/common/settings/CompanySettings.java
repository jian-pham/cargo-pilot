package cargopilot.backend.common.settings;

import java.util.Set;

/** What the current company set for a screen. The module platform answers; here because every module asks (02-design/settings.md). */
public interface CompanySettings {
    /**
     * @param screen its code
     * @param name as a settings file declares it for this screen
     */
    int number(String screen, String name);

    /** The fields of its form that this company requires beside those of the product. Empty for a screen without settings. */
    Set<String> requiredFields(String screen);

    /** How many rows a list shows on one page. */
    default int pageSize(String screen) {
        return number(screen, "page-size");
    }
}
