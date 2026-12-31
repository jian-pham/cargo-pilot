package cargopilot.backend.catalog.application.dto.administrator;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdministratorChange(@NotBlank @Size(max = 100) String displayName, @NotNull Boolean active, int version) {}
