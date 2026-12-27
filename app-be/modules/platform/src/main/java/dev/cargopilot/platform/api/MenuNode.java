package dev.cargopilot.platform.api;

import dev.cargopilot.common.i18n.Names;
import java.util.Locale;
import java.util.Map;

/**
 * One entry of a menu, with everything decided.
 *
 * @param code of a group with the area it was made in, such as ADM_ORG. It stays when the group moves
 * @param parentCode the area of a group, the group of a program, null for an area
 * @param name the main one, for every language that is not in names
 * @param names by language, such as vi
 * @param icon a name for the frontend, or null
 * @param hidden what was set. {@link MenuTree#isHidden} says what counts
 * @param alias the code that the system administrator gave to a program of the product, shown instead of its own, or null
 */
public record MenuNode(MenuKind kind, String code, String parentCode, String name, Map<String, String> names, String icon, int sortOrder, boolean hidden, String alias) {
    public MenuNode(MenuKind kind, String code, String parentCode, String name, Map<String, String> names, String icon, int sortOrder, boolean hidden) {
        this(kind, code, parentCode, name, names, icon, sortOrder, hidden, null);
    }

    /** The same with another main name. */
    public MenuNode named(String other) {
        return new MenuNode(kind, code, parentCode, other, names, icon, sortOrder, hidden, alias);
    }

    /** The same with another code to show. */
    public MenuNode shownAs(String other) {
        return new MenuNode(kind, code, parentCode, name, names, icon, sortOrder, hidden, other);
    }

    /** In the language of the reader, or else the main name. */
    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }
}
