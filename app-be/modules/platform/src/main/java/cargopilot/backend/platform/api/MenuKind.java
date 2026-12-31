package cargopilot.backend.platform.api;

/** The three levels of the menu. A code is unique within its level. */
public enum MenuKind {
    AREA(null),
    GROUP(AREA),
    PROGRAM(GROUP);

    private final MenuKind parent;

    MenuKind(MenuKind parent) {
        this.parent = parent;
    }

    /** The level above, or null for the first one. */
    public MenuKind parent() {
        return parent;
    }
}
