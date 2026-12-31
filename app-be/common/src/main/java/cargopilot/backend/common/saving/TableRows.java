package cargopilot.backend.common.saving;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.SavingTable.Row;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Fills in every row of a table. What a step refuses is said at the row, so that the other rows have their say too. */
final class TableRows<N, C extends StoredRow, E extends BaseEntity> {
    private final TableSteps<N, C, E> steps;
    private final Map<Long, E> known;
    /** Each record once: of two rows about the same one, the second would undo the first. */
    private final Set<Long> seen = new HashSet<>();
    private final List<FieldError> stale = new ArrayList<>();
    private final SavingTable<N, C, E> table = new SavingTable<>(new ArrayList<>(), new ArrayList<>(), new ArrayList<>());

    TableRows(TableSteps<N, C, E> steps, TableChanges<N, C> sent) {
        this.steps = steps;
        var ids = Stream.concat(sent.changed().stream(), sent.deleted().stream()).map(StoredRow::id).collect(Collectors.toSet());
        this.known = ids.isEmpty() ? Map.of() : steps.findAll(ids).stream().collect(Collectors.toMap(BaseEntity::getId, Function.identity()));
        sent.added().forEach(this::add);
        sent.changed().forEach(this::change);
        sent.deleted().forEach(this::delete);
    }

    SavingTable<N, C, E> table() {
        return table;
    }

    /** Those that somebody else changed first. */
    List<FieldError> stale() {
        return stale;
    }

    /** The added rows, then the changed ones. */
    List<Saving<E>> saved() {
        return Stream.concat(table.added().stream(), table.changed().stream()).<Saving<E>>map(Row::saving).toList();
    }

    List<Saving<E>> deleted() {
        return table.deleted().stream().map(Row::saving).toList();
    }

    private void add(N body) {
        table.added().add(new Row<>(body, made("added[" + table.added().size() + "]", body)));
    }

    private void change(C body) {
        var saving = opened("changed[" + table.changed().size() + "]", body);
        table.changed().add(new Row<>(body, saving));
        if (saving.record() == null) {
            saving.wrong("id", FieldError.INVALID);
            return;
        }
        checkVersion(body, saving);
        unlessRefused(saving, one -> steps.change(one.record(), body));
    }

    private void delete(StoredRow body) {
        var saving = opened("deleted[" + table.deleted().size() + "]", body);
        table.deleted().add(new Row<>(body, saving));
        if (saving.record() == null) {
            saving.wrong(Saving.FIRST_FIELD, FieldError.INVALID);
        } else {
            checkVersion(body, saving);
        }
    }

    private Saving<E> made(String row, N body) {
        try {
            return new Saving<>(row, steps.create(body), null, null);
        } catch (Problem refusal) {
            var saving = new Saving<E>(row, null, null, null);
            saving.wrong(refusal);
            return saving;
        }
    }

    private Saving<E> opened(String row, StoredRow body) {
        E record = seen.add(body.id()) ? known.get(body.id()) : null;
        return record == null ? new Saving<>(row, null, Map.of(), null) : Saving.opened(row, record, steps);
    }

    private void checkVersion(StoredRow sent, Saving<E> saving) {
        if (sent.version() != saving.record().getVersion()) {
            stale.add(saving.inRow(FieldError.of("version", FieldError.STALE)));
        }
    }

    static <E extends BaseEntity> void unlessRefused(Saving<E> saving, Consumer<Saving<E>> step) {
        try {
            step.accept(saving);
        } catch (Problem refusal) {
            saving.wrong(refusal);
        }
    }
}
