package cargopilot.backend.catalog.application.dto.role;

import jakarta.validation.constraints.NotNull;
import java.util.Set;

/** @param controls the codes of all buttons the role shall have. Opening a screen is added to anything else on it */
public record StartingRightsChange(@NotNull Set<@NotNull String> controls, int version) {}
