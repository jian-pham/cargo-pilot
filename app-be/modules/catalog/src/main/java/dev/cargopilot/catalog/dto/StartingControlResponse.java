package dev.cargopilot.catalog.dto;

/** One button, as in the table of a company's role. */
public record StartingControlResponse(String code, String name, String programCode, String programName, boolean given) {}
