package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.saving.step.Saving;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** One record in a save, with what only {@link cargopilot.backend.common.saving.RecordGate} and its parts may know. Steps see a {@link Saving}. */
public final class SavingRecord<E extends BaseEntity> implements Saving<E> {
    /** Where a refusal without a field stands in a table. A deleted row too, because no cell shows its id. */
    static final String FIRST_FIELD = "code";

    static final String CREATE = "create";
    public static final String UPDATE = "update";
    public static final String DELETE = "delete";

    private final String row;
    private final String verb;
    private final Instant at = Instant.now();
    private final E record;
    private final Map<String, String> before;
    private final Object stored;
    private final List<FieldError> wrong = new ArrayList<>();
    private final List<FieldError> warnings = new ArrayList<>();
    private final List<OptRun<E, ?>> options = new ArrayList<>();
    private int writtenVersion;

    /**
     * @param row of a table, such as {@code changed[3]}, or null
     * @param verb create, update, delete, or the name of an action
     * @param before the fields for rules as they are stored, or null for a new record
     * @param stored what the steps remember of the record as it was
     */
    private SavingRecord(String row, String verb, E record, Map<String, String> before, Object stored) {
        this.row = row;
        this.verb = verb;
        this.record = record;
        this.before = before;
        this.stored = stored;
    }

    /** @param record that is new, or null when it could not be made */
    public static <E extends BaseEntity> SavingRecord<E> added(String row, E record) {
        return new SavingRecord<>(row, CREATE, record, null, null);
    }

    /** A stored record, before a step changes it. */
    public static <E extends BaseEntity> SavingRecord<E> opened(String row, String verb, E record, RecordFields<E> fields, Object stored) {
        return new SavingRecord<>(row, verb, record, fields.valuesOf(record), stored);
    }

    /** A row about a record that is not there. */
    static <E extends BaseEntity> SavingRecord<E> missing(String row, String verb) {
        return new SavingRecord<>(row, verb, null, Map.of(), null);
    }

    /** No save at all: a stored record that is only read. */
    static <E extends BaseEntity> SavingRecord<E> viewed(E record) {
        return new SavingRecord<>(null, "view", record, Map.of(), null);
    }

    @Override
    public E record() {
        return record;
    }

    @Override
    public boolean added() {
        return before == null;
    }

    @Override
    public <T> T stored(Class<T> type) {
        return type.cast(stored);
    }

    @Override
    public void wrong(String field, String code, Object... values) {
        wrong(FieldError.of(field, code, values));
    }

    @Override
    public void warn(String field, String code, Object... values) {
        warnings.add(inRow(FieldError.of(field, code, values)));
    }

    @Override
    public boolean isRefused() {
        return !wrong.isEmpty();
    }

    void wrong(FieldError error) {
        wrong.add(inRow(error));
    }

    /** Says a refusal that was thrown at the row, so that the other rows have their say too. */
    void wrong(Problem refusal) {
        wrong.addAll(refusal.inRow(row, FIRST_FIELD));
    }

    boolean isWrong(String field) {
        String name = inRow(FieldError.of(field, FieldError.INVALID)).name();
        return wrong.stream().anyMatch(one -> one.name().equals(name));
    }

    FieldError inRow(FieldError error) {
        return row == null ? error : error.inRow(row);
    }

    String verb() {
        return verb;
    }

    Instant at() {
        return at;
    }

    /** Those that have begun, in their order. */
    List<OptRun<E, ?>> options() {
        return options;
    }

    void written() {
        writtenVersion = record.getVersion();
    }

    int writtenVersion() {
        return writtenVersion;
    }

    public Map<String, String> before() {
        return before;
    }

    List<FieldError> allWarnings() {
        return warnings;
    }

    List<FieldError> allWrong() {
        return wrong;
    }
}
