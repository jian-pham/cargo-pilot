package cargopilot.backend.catalog.application.dto.program;

/**
 * @param met whether the rule would do something
 * @param value that it would fill in, or null
 * @param message that the user would read, in the language of the caller, or null
 */
public record RuleTrialResponse(boolean met, String value, String message) {}
