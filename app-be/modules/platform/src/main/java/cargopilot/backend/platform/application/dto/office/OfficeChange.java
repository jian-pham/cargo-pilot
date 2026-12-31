package cargopilot.backend.platform.application.dto.office;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** @param timeZone a name such as America/Toronto, never an offset */
public record OfficeChange(@NotBlank @Size(max = 100) String name, @NotBlank String timeZone, @NotNull Boolean active, int version) {}
