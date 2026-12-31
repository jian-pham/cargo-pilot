package cargopilot.backend.platform.application.dto.role;

import jakarta.validation.constraints.NotNull;
import java.util.Set;

/** @param controls the codes of all controls the role shall have. Opening a screen is added to anything else on it */
public record RoleControlsChange(@NotNull Set<@NotNull String> controls, int version) {}
