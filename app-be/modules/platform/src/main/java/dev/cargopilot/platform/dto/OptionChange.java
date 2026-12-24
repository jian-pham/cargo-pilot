package dev.cargopilot.platform.dto;

import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.JsonNode;

public record OptionChange(@NotNull JsonNode value) {}
