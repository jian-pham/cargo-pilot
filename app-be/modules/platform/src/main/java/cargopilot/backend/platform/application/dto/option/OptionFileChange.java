package cargopilot.backend.platform.application.dto.option;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** @param version of the options that the user compared the file with */
public record OptionFileChange(@NotNull @Valid OptionFile file, @NotNull Integer version) {}
