package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.internal.AddedTableSteps;
import cargopilot.backend.common.saving.internal.Additions;
import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.saving.table.StoredRow;
import cargopilot.backend.common.saving.table.TableChanges;
import cargopilot.backend.common.saving.table.TableSteps;
import java.util.List;

/** The same for a record that is saved in a whole table too. What was added runs for each row, and what it refuses is said at the row. */
public final class TableCall<N, C extends StoredRow, E extends BaseEntity> extends RecordCall<N, C, E, TableCall<N, C, E>> {
    private final TableSteps<N, C, E> steps;

    TableCall(RecordGate gate, TableSteps<N, C, E> steps, Additions<E> added) {
        super(gate, added);
        this.steps = steps;
    }

    @Override
    TableCall<N, C, E> with(Additions<E> added) {
        return new TableCall<>(gate, steps, added);
    }

    @Override
    TableSteps<N, C, E> steps() {
        return new AddedTableSteps<>(steps, added);
    }

    public List<E> saveTable(TableChanges<N, C> sent) {
        return gate.saveTable(steps(), sent);
    }

    public <R> List<R> saveTable(TableChanges<N, C> sent, Answers<E, R> answers) {
        return gate.saveTable(steps(), sent, answers);
    }
}
