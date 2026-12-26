package dev.cargopilot.catalog.dto;

import dev.cargopilot.platform.api.AddedProgram;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** A new row of {@link ProgramChanges}. The table shows no way to type buttons, so they are entered afterwards. */
public record TypedProgram(@NotBlank @Pattern(regexp = AddedProgram.CODE) String code, @NotBlank @Size(max = 100) String name) {}
