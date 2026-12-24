package dev.cargopilot.platform.api;

/** What one layer of the menu says about one entry, as it is stored. Null means: as the layer before. */
public record MenuValues(MenuKind kind, String code, String parentCode, String nameEn, String nameVi, String icon, Integer sortOrder, Boolean hidden) {
    static MenuValues none(MenuKind kind, String code) {
        return new MenuValues(kind, code, null, null, null, null, null, null);
    }

    /** Nothing differs, so nothing needs to be stored. */
    public boolean isEmpty() {
        return parentCode == null && nameEn == null && nameVi == null && icon == null && sortOrder == null && hidden == null;
    }
}
