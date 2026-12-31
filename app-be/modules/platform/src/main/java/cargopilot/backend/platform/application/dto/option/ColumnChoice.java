package cargopilot.backend.platform.application.dto.option;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** One column of a grid, as somebody arranged it. @param width in pixels. Null: it takes its share of the room */
public record ColumnChoice(@NotNull String name, @Min(40) @Max(2000) Integer width, boolean hidden) {}
