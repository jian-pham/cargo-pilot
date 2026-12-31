package cargopilot.backend.trial.domain.model;

/** How far an order is. The rules are made up, to try actions (ADR 0039, point 9). */
public enum DemoState {
    DRAFT, CONFIRMED, ISSUED, CANCELLED;

    public boolean canBecome(DemoState next) {
        return switch (next) {
            case DRAFT -> false;
            case CONFIRMED -> this == DRAFT;
            case ISSUED -> this == CONFIRMED;
            case CANCELLED -> this != CANCELLED;
        };
    }

    /** Whether its fields can still be changed, and the order deleted. */
    public boolean isOpen() {
        return this == DRAFT || this == CONFIRMED;
    }
}
