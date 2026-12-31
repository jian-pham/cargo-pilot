package cargopilot.backend.catalog.application.dto.program;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What was changed in the table, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].name}.
 *
 * @param added the newest first, as the table has them. The one that was typed first stands first in its group. May be left out
 * @param deleted only those that were added and that no package has. May be left out
 */
public record ProgramChanges(
        @Size(max = 200) List<@NotNull @Valid NewProgram> added,
        @NotNull @Size(max = 200) List<@NotNull @Valid ChangedProgram> changed,
        @Size(max = 200) List<@NotNull @Valid DeletedProgram> deleted) {
    public ProgramChanges {
        added = added == null ? List.of() : added;
        deleted = deleted == null ? List.of() : deleted;
    }
}
