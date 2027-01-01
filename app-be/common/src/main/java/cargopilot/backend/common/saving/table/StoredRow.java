package cargopilot.backend.common.saving.table;

/** A row of {@link TableChanges} that changes or deletes a record. {@code version} is the one that the user saw. */
public interface StoredRow {
    Long id();

    int version();
}
