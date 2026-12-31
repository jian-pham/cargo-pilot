package cargopilot.backend.catalog.application.dto.tenant;

import jakarta.validation.constraints.NotNull;
import java.util.Map;

/** @param values all that are chosen, by the name of the option. One that is left out follows the product */
public record LogicChange(@NotNull Map<String, String> values, int version) {}
