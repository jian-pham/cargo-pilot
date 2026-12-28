package dev.cargopilot.platform.dto;

import dev.cargopilot.common.saving.StoredRow;
import jakarta.validation.constraints.NotNull;

/** One row of {@link ChoiceChanges}. {@code version} is the one that the user saw. */
public record DeletedChoice(@NotNull Long id, int version) implements StoredRow {}
