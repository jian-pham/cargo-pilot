package cargopilot.backend.common.saving.table;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.Saving;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.function.Function;

/** A whole table on its way through the steps of a save. It has every row, also those that are wrong already. */
public record SavingTable<N, C extends StoredRow, E extends BaseEntity>(List<Row<N, E>> added, List<Row<C, E>> changed, List<Row<StoredRow, E>> deleted) {
    /**
     * @param sent what the user sent for it
     * @param saving its record is null when it could not be made, or is not there
     */
    public record Row<B, E extends BaseEntity>(B sent, Saving<E> saving) {}

    /**
     * Refuses every added row whose value is taken, by a stored record or by a row before it.
     *
     * @param taken by the stored records
     */
    public void requireFree(String field, Function<N, String> value, Collection<String> taken) {
        var used = new HashSet<>(taken);
        added.stream().filter(row -> !used.add(value.apply(row.sent()))).forEach(row -> row.saving().wrong(field, FieldError.IN_USE));
    }
}
