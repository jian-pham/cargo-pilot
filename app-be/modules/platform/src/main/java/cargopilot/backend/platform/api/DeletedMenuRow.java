package cargopilot.backend.platform.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** An own area or group that {@link MenuChanges} deletes. */
public record DeletedMenuRow(@NotNull MenuKind kind, @NotBlank @Size(max = 30) String code, Integer version) {}
