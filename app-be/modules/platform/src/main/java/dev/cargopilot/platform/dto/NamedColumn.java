package dev.cargopilot.platform.dto;

/** A column that a company can arrange. @param fixed it cannot be hidden */
public record NamedColumn(String name, String label, boolean fixed) {}
