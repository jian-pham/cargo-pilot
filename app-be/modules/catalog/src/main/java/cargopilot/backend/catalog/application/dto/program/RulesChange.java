package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.common.rules.Rule;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * All rules of one program, in their order. What is wrong with one is said at its field by the service, not by annotations.
 *
 * @param number of the version that the administrator started from
 */
public record RulesChange(@NotNull Integer number, @NotNull @Size(max = 50) List<@NotNull Rule> rules) {}
