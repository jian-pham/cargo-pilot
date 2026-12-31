package cargopilot.backend.platform.application.dto.option;

import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.JsonNode;

/** @param locked users follow it. Only for the columns of a screen */
public record OptionChange(@NotNull JsonNode value, boolean locked) {}
