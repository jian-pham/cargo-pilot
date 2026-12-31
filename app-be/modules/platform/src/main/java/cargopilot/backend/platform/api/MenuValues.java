package cargopilot.backend.platform.api;

import java.util.Map;

/**
 * What one layer of the menu says about one entry, as it is stored. Null means: as the layer before.
 *
 * @param names only the languages in which this layer differs, or null
 */
public record MenuValues(MenuKind kind, String code, String parentCode, String name, Map<String, String> names, String icon, Integer sortOrder, Boolean hidden) {
    static MenuValues none(MenuKind kind, String code) {
        return new MenuValues(kind, code, null, null, null, null, null, null);
    }

    /** Nothing differs, so nothing needs to be stored. */
    public boolean isEmpty() {
        return parentCode == null && name == null && names == null && icon == null && sortOrder == null && hidden == null;
    }
}
