package dev.cargopilot.catalog.dto;

import dev.cargopilot.platform.api.AddedProgram;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * One row of {@link ProgramChanges}. As in {@link ProgramChange}, what is null or absent stays as it is.
 *
 * @param code also one that the product only reserves: it is then added, and turned off unless `active` says otherwise
 * @param version null for a reserved one
 */
public record ChangedProgram(@NotBlank @Size(max = 30) String code, @Pattern(regexp = AddedProgram.CODE) String newCode, @Size(max = 100) String name, Boolean active,
        @Size(max = 200) @Pattern(regexp = NewProgram.PAGE) String page, @Size(max = 100) @Pattern(regexp = NewProgram.URL) String url,
        @Size(max = 50) List<@NotNull @Valid NewControl> controls, Integer version) {
    public ProgramChange change() {
        return new ProgramChange(newCode, name, active, page, url, controls, version);
    }
}
