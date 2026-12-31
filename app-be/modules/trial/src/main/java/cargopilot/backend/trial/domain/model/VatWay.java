package cargopilot.backend.trial.domain.model;

/** How VAT gets into a bill. */
public enum VatWay {
    /** The user types the amount. */
    BY_HAND,
    /** Worked out, as one line for the whole bill. */
    ONE_LINE,
    /** Worked out, as one line for each percentage. */
    PER_RATE
}
