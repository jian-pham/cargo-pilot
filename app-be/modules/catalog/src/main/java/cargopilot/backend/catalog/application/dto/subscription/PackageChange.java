package cargopilot.backend.catalog.application.dto.subscription;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;

/** The code never changes. */
public record PackageChange(@NotBlank @Size(max = 100) String name, @Min(1) int maxUsers, @NotNull Set<@NotNull String> programs, int version) {}
