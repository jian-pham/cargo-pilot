package dev.cargopilot.catalog.dto;

import dev.cargopilot.platform.api.AddedProgram;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** One row of {@link ProgramChanges}. As in {@link ProgramChange}, what is null or absent stays as it is. */
public record ChangedProgram(@NotBlank @Size(max = 30) String code, @Pattern(regexp = AddedProgram.CODE) String newCode, @Size(max = 100) String name, Boolean active, int version) {
    public ProgramChange change() {
        return new ProgramChange(newCode, name, active, null, version);
    }
}
