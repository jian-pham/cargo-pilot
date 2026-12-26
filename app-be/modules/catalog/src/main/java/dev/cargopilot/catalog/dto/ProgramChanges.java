package dev.cargopilot.catalog.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What was changed in the table, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].name}. None is
 * added here: a new program has buttons, which the table does not show.
 *
 * @param deleted only those that were added and that no package has. May be left out
 */
public record ProgramChanges(@NotNull @Size(max = 200) List<@NotNull @Valid ChangedProgram> changed, @Size(max = 200) List<@NotNull @Valid DeletedProgram> deleted) {
    public ProgramChanges {
        deleted = deleted == null ? List.of() : deleted;
    }
}
