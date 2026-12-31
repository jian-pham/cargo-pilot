package cargopilot.backend.platform.application.dto.office;

/** How many active users an office has. */
public record OfficeUse(String office, long users) {}
