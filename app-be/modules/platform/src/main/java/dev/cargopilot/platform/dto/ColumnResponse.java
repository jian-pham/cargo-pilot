package dev.cargopilot.platform.dto;

/** @param fixed it cannot be hidden */
public record ColumnResponse(String name, Integer width, boolean hidden, boolean fixed) {}
