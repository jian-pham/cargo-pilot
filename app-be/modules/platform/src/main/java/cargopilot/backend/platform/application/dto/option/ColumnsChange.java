package cargopilot.backend.platform.application.dto.option;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** @param columns in the order in which they stand */
public record ColumnsChange(@NotNull @Size(max = 200) List<@NotNull @Valid ColumnChoice> columns) {}
