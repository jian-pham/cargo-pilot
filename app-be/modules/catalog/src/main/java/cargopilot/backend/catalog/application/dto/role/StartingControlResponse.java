package cargopilot.backend.catalog.application.dto.role;

/** One button, as in the table of a company's role. {@code shared}: another button of the screen needs the same right. */
public record StartingControlResponse(String code, String name, String programCode, String programName, boolean given, boolean shared) {}
