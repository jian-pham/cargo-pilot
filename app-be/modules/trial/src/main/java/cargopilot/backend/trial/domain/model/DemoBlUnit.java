package cargopilot.backend.trial.domain.model;

/** What a charge is counted by. */
public enum DemoBlUnit {
    BILL(true), CONTAINER(true), CBM(false), KG(false), TON(true),
    /** The larger of tons and cubic metres. */
    REVENUE_TON(false),
    TRUCK(true);

    private final boolean whole;

    DemoBlUnit(boolean whole) {
        this.whole = whole;
    }

    /** Whether there is no half of it. */
    public boolean isWhole() {
        return whole;
    }
}
