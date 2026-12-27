package dev.cargopilot.platform.api;

public enum ButtonComparison {
    IS, IS_NOT, ONE_OF, EMPTY, NOT_EMPTY;

    /** Whether it can be asked with that many values. */
    public boolean takes(int values) {
        return switch (this) {
            case IS, IS_NOT -> values == 1;
            case ONE_OF -> values > 0;
            case EMPTY, NOT_EMPTY -> values == 0;
        };
    }
}
