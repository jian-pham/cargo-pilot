package cargopilot.backend.platform.application.dto.choice;

/** One choice for a form and a list, named for the reader. */
public record ChoiceOption(String code, String name, boolean active) {}
