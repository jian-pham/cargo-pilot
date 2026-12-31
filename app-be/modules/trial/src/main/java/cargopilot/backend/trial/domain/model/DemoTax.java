package cargopilot.backend.trial.domain.model;

/** The tax law of the company. */
public enum DemoTax {
    NONE,
    /** Added to the price. */
    VAT,
    /** Added too, and the customer keeps a part of the price back for the tax office. */
    IVA
}
