package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.table.SavingTable.Row;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.StoredRow;
import cargopilot.backend.common.saving.table.TableChanges;
import cargopilot.backend.common.saving.table.TableSteps;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Fills in every row of a table. What a step refuses is said at the row, so that the other rows have their say too. */
public final class TableRows<N, C extends StoredRow, E extends BaseEntity> {
    private final TableSteps<N, C, E> steps;
    private final Map<Long, E> known;
    /** Each record once: of two rows about the same one, the second would undo the first. */
    private final Set<Long> seen = new HashSet<>();
    private final List<FieldError> stale = new ArrayList<>();
    /** The added rows, then the changed ones. */
    private final List<SavingRecord<E>> saved = new ArrayList<>();
    private final List<SavingRecord<E>> deleted = new ArrayList<>();
    private final SavingTable<N, C, E> table = new SavingTable<>(new ArrayList<>(), new ArrayList<>(), new ArrayList<>());

    public TableRows(TableSteps<N, C, E> steps, TableChanges<N, C> sent) {
        this.steps = steps;
        var ids = sent.storedIds();
        this.known = ids.isEmpty() ? Map.of() : steps.findAll(ids).stream().collect(Collectors.toMap(BaseEntity::getId, Function.identity()));
        sent.added().forEach(this::add);
        sent.changed().forEach(this::change);
        sent.deleted().forEach(this::delete);
    }

    public SavingTable<N, C, E> table() {
        return table;
    }

    /** Those that somebody else changed first. */
    public List<FieldError> stale() {
        return stale;
    }

    /** The added rows, then the changed ones. */
    public List<SavingRecord<E>> saved() {
        return saved;
    }

    public List<SavingRecord<E>> deleted() {
        return deleted;
    }

    private void add(N body) {
        var saving = made("added[" + table.added().size() + "]", body);
        table.added().add(new Row<>(body, saving));
        saved.add(saving);
    }

    private void change(C body) {
        var saving = opened("changed[" + table.changed().size() + "]", SavingRecord.UPDATE, body);
        table.changed().add(new Row<>(body, saving));
        saved.add(saving);
        if (saving.record() == null) {
            saving.wrong("id", FieldError.INVALID);
            return;
        }
        boolean current = checkVersion(body, saving);
        try {
            steps.change(saving.record(), body);
        } catch (Problem refusal) {
            if (current) {
                saving.wrong(refusal);
            } else {
                // Somebody else took away what this row still names, such as a line (ADR 0043). That it is old is what the user is told.
                saved.remove(saving);
            }
        }
    }

    private void delete(StoredRow body) {
        var saving = opened("deleted[" + table.deleted().size() + "]", SavingRecord.DELETE, body);
        table.deleted().add(new Row<>(body, saving));
        deleted.add(saving);
        if (saving.record() == null) {
            saving.wrong(SavingRecord.FIRST_FIELD, FieldError.INVALID);
        } else {
            checkVersion(body, saving);
        }
    }

    private SavingRecord<E> made(String row, N body) {
        try {
            return SavingRecord.added(row, steps.create(body));
        } catch (Problem refusal) {
            var saving = SavingRecord.<E>added(row, null);
            saving.wrong(refusal);
            return saving;
        }
    }

    private SavingRecord<E> opened(String row, String verb, StoredRow body) {
        E record = seen.add(body.id()) ? known.get(body.id()) : null;
        return record == null ? SavingRecord.missing(row, verb) : SavingRecord.opened(row, verb, record, steps.fields(), steps.remember(record));
    }

    private boolean checkVersion(StoredRow sent, SavingRecord<E> saving) {
        boolean current = sent.version() == saving.record().getVersion();
        if (!current) {
            stale.add(saving.inRow(FieldError.of("version", FieldError.STALE)));
        }
        return current;
    }

    public static <E extends BaseEntity> void unlessRefused(SavingRecord<E> saving, Consumer<SavingRecord<E>> step) {
        try {
            step.accept(saving);
        } catch (Problem refusal) {
            saving.wrong(refusal);
        }
    }
}
