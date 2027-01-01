package cargopilot.backend.catalog.application.dto.subscription;

import cargopilot.backend.common.saving.table.StoredRow;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;

/** One row of {@link PackageChanges}. {@code version} is the one that the user saw. */
public record ChangedPackage(
        @NotNull Long id, @NotBlank @Size(max = 100) String name, @Min(1) int maxUsers, @NotNull Set<@NotNull String> programs, int version) implements StoredRow {}
