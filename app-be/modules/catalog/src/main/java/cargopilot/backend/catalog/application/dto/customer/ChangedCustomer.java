package cargopilot.backend.catalog.application.dto.customer;

import cargopilot.backend.common.saving.table.StoredRow;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** One row of {@link CustomerChanges}. {@code version} is the one that the user saw. */
public record ChangedCustomer(@NotNull Long id, @NotBlank @Size(max = 200) String name, @Size(max = 200) String contact, int version) implements StoredRow {}
