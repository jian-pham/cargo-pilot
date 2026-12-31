package cargopilot.backend.common.rules;

/** What a rule does when its conditions are met, in the order in which they run. */
public enum RuleAction {
    /** Puts a value into a field that is empty. */
    FILL,
    /** Nothing is saved. */
    REFUSE,
    /** Nothing is saved until the user says that it is meant so. */
    WARN
}
