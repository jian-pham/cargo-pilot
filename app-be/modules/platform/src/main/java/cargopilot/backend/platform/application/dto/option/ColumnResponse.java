package cargopilot.backend.platform.application.dto.option;

/** @param fixed it cannot be hidden */
public record ColumnResponse(String name, Integer width, boolean hidden, boolean fixed) {}
