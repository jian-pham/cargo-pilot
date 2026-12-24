package dev.cargopilot.platform.api;

import dev.cargopilot.common.i18n.Names;
import java.util.Locale;
import java.util.Map;

/**
 * One thing that can be allowed on a program, whoever brought it: a release, or the system administrator.
 *
 * @param programCode null while there is no screen for it yet
 * @param code the permission, such as partner:write
 * @param name the main one, for every language that is not in names
 */
public record MenuControl(String programCode, String code, String name, Map<String, String> names) {
    /** In the language of the reader, or else the main name. */
    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }
}
