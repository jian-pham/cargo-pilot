package cargopilot.backend.common.rules;

/** How a condition asks about a field. */
public enum Comparison {
    IS, IS_NOT, ONE_OF, EMPTY, NOT_EMPTY,
    /** Differs from the stored record. Only a rule can ask it, and it is never true of a new record. */
    CHANGED;

    /** Whether it can be asked with that many values. */
    public boolean takes(int values) {
        return switch (this) {
            case IS, IS_NOT -> values == 1;
            case ONE_OF -> values > 0;
            case EMPTY, NOT_EMPTY, CHANGED -> values == 0;
        };
    }
}
