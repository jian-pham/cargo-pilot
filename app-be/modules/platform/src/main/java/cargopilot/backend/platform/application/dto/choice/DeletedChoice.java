package cargopilot.backend.platform.application.dto.choice;

import cargopilot.backend.common.saving.table.StoredRow;
import jakarta.validation.constraints.NotNull;

/** One row of {@link ChoiceChanges}. {@code version} is the one that the user saw. */
public record DeletedChoice(@NotNull Long id, int version) implements StoredRow {}
