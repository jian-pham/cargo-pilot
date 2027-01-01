package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.StoredRow;
import cargopilot.backend.common.saving.table.TableSteps;
import java.util.Collection;
import java.util.Set;

/** The same for a record that is saved in a whole table. What is added runs for each row. */
public final class AddedTableSteps<N, C extends StoredRow, E extends BaseEntity> extends AddedSteps<N, C, E> implements TableSteps<N, C, E> {
    private final TableSteps<N, C, E> steps;

    public AddedTableSteps(TableSteps<N, C, E> steps, Additions<E> added) {
        super(steps, added);
        this.steps = steps;
    }

    @Override
    public Collection<E> findAll(Set<Long> ids) {
        return steps.findAll(ids);
    }

    @Override
    public void checkTable(SavingTable<N, C, E> table) {
        steps.checkTable(table);
    }
}
