package cargopilot.backend.platform.api;

import cargopilot.backend.common.i18n.Names;
import java.util.Locale;
import java.util.Map;

/**
 * One thing that can be allowed on a program, whoever brought it: a release, or the system administrator.
 *
 * @param programCode null while there is no screen for it yet
 * @param code the permission, such as partner:write
 * @param name the main one, for every language that is not in names
 * @param shared another button of the program needs the same right, so its call is not refused to whoever only has the other one
 */
public record MenuControl(String programCode, String code, String name, Map<String, String> names, boolean shared) {
    public MenuControl(String programCode, String code, String name, Map<String, String> names) {
        this(programCode, code, name, names, false);
    }

    /** In the language of the reader, or else the main name. */
    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }
}
