package cargopilot.backend.common.rules;

/** Only ON counts. DRAFT was never meant to count yet, OFF not any more. */
public enum RuleState {
    DRAFT, ON, OFF
}
