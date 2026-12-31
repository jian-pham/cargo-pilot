package cargopilot.backend.common.settings;

import jakarta.validation.constraints.NotNull;

/** Whether somebody wants to see things move, a tenant's user or a system administrator. */
public record AnimationsChange(@NotNull Boolean animations) {}
