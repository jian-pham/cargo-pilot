package cargopilot.backend.common.saving.table;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** What was changed in a table, to be saved as a whole or not at all (ADR 0030). */
public record TableChanges<N, C extends StoredRow>(List<N> added, List<C> changed, List<? extends StoredRow> deleted) {
    /** Of a table that deletes nothing. */
    public TableChanges(List<N> added, List<C> changed) {
        this(added, changed, List.of());
    }

    /** Of the changed and the deleted rows. One may be null: that row is refused. */
    public Set<Long> storedIds() {
        return Stream.concat(changed.stream(), deleted.stream()).map(StoredRow::id).collect(Collectors.toSet());
    }
}
