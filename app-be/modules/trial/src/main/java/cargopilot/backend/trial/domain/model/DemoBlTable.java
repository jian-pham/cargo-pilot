package cargopilot.backend.trial.domain.model;

/** The three tables with the freight of a bill of lading, by the names that they have in the JSON. The messages choose the name of a table by its place here. */
public enum DemoBlTable {
    /** Account receivable. */
    CHARGES("charges"),
    /** Debit/Credit, with the agent. */
    AGENT_CHARGES("agentCharges"),
    /** Account payable. */
    COSTS("costs");

    private final String field;

    DemoBlTable(String field) {
        this.field = field;
    }

    public String field() {
        return field;
    }

    /** The name of one cell, such as charges[0].quantity. */
    public String cell(int line, String column) {
        return field + "[" + line + "]." + column;
    }
}
