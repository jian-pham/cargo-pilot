package dev.cargopilot.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;

/** One row of {@link ProgramChanges}. As in {@link ProgramChange}, what is null or absent stays as it is. */
public record ChangedProgram(@NotBlank @Size(max = 30) String code, @Size(max = 100) String name, Map<String, String> names, Boolean active, int version) {
    public ProgramChange change() {
        return new ProgramChange(name, names, active, null, version);
    }
}
