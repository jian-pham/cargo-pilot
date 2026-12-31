package cargopilot.backend.catalog.domain.model;

/** How the codes of customers and packages are written. */
public final class Codes {
    public static final String PATTERN = "[A-Z0-9][A-Z0-9_-]*";
    public static final int MAX_LENGTH = 30;

    private Codes() {}
}
