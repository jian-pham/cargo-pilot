package cargopilot.backend.common.saving;

import java.util.List;

/** What was changed in a table, to be saved as a whole or not at all (ADR 0030). */
public record TableChanges<N, C extends StoredRow>(List<N> added, List<C> changed, List<? extends StoredRow> deleted) {
    /** Of a table that deletes nothing. */
    public TableChanges(List<N> added, List<C> changed) {
        this(added, changed, List.of());
    }
}
