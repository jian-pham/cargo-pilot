package cargopilot.backend.platform.api;

import cargopilot.backend.common.i18n.Names;
import java.util.Locale;
import java.util.Map;

/**
 * Buttons of a screen that belong together.
 *
 * @param menu they open from one button. Else they stand side by side
 */
public record ButtonGroup(String id, String name, Map<String, String> names, boolean menu) {
    public ButtonGroup {
        names = names == null ? Map.of() : names;
    }

    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }
}
