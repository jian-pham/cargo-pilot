package cargopilot.backend.common.saving;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.RecordFields;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** One record on its way through the steps of a save. */
public final class Saving<E extends BaseEntity> {
    /** Where a refusal without a field stands in a table. A deleted row too, because no cell shows its id. */
    static final String FIRST_FIELD = "code";

    static final String CREATE = "create";
    static final String UPDATE = "update";
    static final String DELETE = "delete";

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
    private Saving(String row, String verb, E record, Map<String, String> before, Object stored) {
        this.row = row;
        this.verb = verb;
        this.record = record;
        this.before = before;
        this.stored = stored;
    }

    /** @param record that is new, or null when it could not be made */
    static <E extends BaseEntity> Saving<E> added(String row, E record) {
        return new Saving<>(row, CREATE, record, null, null);
    }

    /** A stored record, before a step changes it. */
    static <E extends BaseEntity> Saving<E> opened(String row, String verb, E record, RecordFields<E> fields, Object stored) {
        return new Saving<>(row, verb, record, fields.valuesOf(record), stored);
    }

    /** A row about a record that is not there. */
    static <E extends BaseEntity> Saving<E> missing(String row, String verb) {
        return new Saving<>(row, verb, null, Map.of(), null);
    }

    /** No save at all: a stored record that is only read. */
    static <E extends BaseEntity> Saving<E> viewed(E record) {
        return new Saving<>(null, "view", record, Map.of(), null);
    }

    public E record() {
        return record;
    }

    /** Whether it is a new record. */
    public boolean added() {
        return before == null;
    }

    /** What {@link SaveSteps#remember} answered before the record was changed. Null for a new record. */
    public <T> T stored(Class<T> type) {
        return type.cast(stored);
    }

    /** Refuses the save, once every check has had its say. The text is field.{code}. */
    public void wrong(String field, String code, Object... values) {
        wrong(FieldError.of(field, code, values));
    }

    /** Asks the user before it is saved, when nothing is refused. The text is field.{code}, and the caller accepts it by that code. */
    public void warn(String field, String code, Object... values) {
        warnings.add(inRow(FieldError.of(field, code, values)));
    }

    /** Whether something was refused so far. A check that is slow, or needs what is right already, can stop here. */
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

    Map<String, String> before() {
        return before;
    }

    List<FieldError> allWarnings() {
        return warnings;
    }

    List<FieldError> allWrong() {
        return wrong;
    }
}
