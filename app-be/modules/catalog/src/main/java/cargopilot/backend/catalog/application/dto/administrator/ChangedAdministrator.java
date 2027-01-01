package cargopilot.backend.catalog.application.dto.administrator;

import cargopilot.backend.common.saving.table.StoredRow;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** One row of {@link AdministratorChanges}. {@code version} is the one that the user saw. */
public record ChangedAdministrator(@NotNull Long id, @NotBlank @Size(max = 100) String displayName, @NotNull Boolean active, int version) implements StoredRow {}
