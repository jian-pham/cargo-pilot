package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.rules.RecordFields;
import java.util.List;

/**
 * What is special about saving one kind of record. {@link cargopilot.backend.common.saving.RecordGate} calls the steps, always in this order (ADR 0035).
 *
 * @param <N> what is sent for a new record
 * @param <C> what is sent to change one
 */
public interface SaveSteps<N, C, E extends BaseEntity> {
    /** For the log, such as "trade partner". */
    String name();

    RecordStore<E, Long> repository();

    /** What the rules of the system administrator can ask and fill in. Always the same answer. */
    default RecordFields<E> fields() {
        return RecordFields.none();
    }

    /** Replace it to lock the record, or whatever must not change meanwhile. */
    default E find(long id) {
        return repository().findById(id).orElseThrow(() -> Problem.notFound(name(), id));
    }

    /**
     * What {@link #check} and {@link #after} must know of a stored record as it was, because then it is changed already. They read it
     * with {@link Saving#stored}.
     */
    default Object remember(E record) {
        return null;
    }

    /** Before: makes the record and fills in what can be worked out. What is wrong is said in {@link #check}. */
    E create(N body);

    /** Before: the same for a stored record. */
    void change(E record, C body);

    /**
     * Before: works out what follows from the fields, such as totals. The rules have filled in by now, and cannot change what is worked out here.
     * A field may still be missing or wrong: then leave its results alone, because {@link #check} comes next and refuses.
     */
    default void calculate(Saving<E> saving) {}

    /**
     * Before: says everything that is wrong, with {@link Saving#wrong}, and what the user should be asked about, with {@link Saving#warn}. Changes nothing. Rules have filled in already, and check next.
     * A query for this kind of record makes Hibernate write the changed one first, so it finds the new values.
     */
    default void check(Saving<E> saving) {}

    /**
     * What companies do differently here, each in a class of its own. This only declares them. The order is set for each company (ADR 0041), and this one counts where none is.
     * What must run before a step, the step says itself: {@link OptStep#needs}.
     */
    default List<OptStep<E, ?>> options() {
        return List.of();
    }

    /**
     * Options that a new record keeps although no step of its save asks for them, such as those of its {@link RecordAction}s. Those of {@link #options} are kept without this.
     * Take them from the step, {@code confirmStep.option()}, so that one class only knows the constant.
     */
    default List<LogicOption<?>> keeps() {
        return List.of();
    }

    /**
     * Whether creating, changing and deleting one is refused unless the caller names every choice that counts ({@link cargopilot.backend.common.saving.port.SeenChoices}). True for a record whose screen
     * is a {@code ScreenGate}: that has no form without the settings, so a save without them comes from a screen that is broken. An import or a job that saves one would be refused too: there is none yet.
     */
    default boolean needsSeenChoices() {
        return false;
    }

    /** What needs the id of a new record, such as the link of a new user. Lines such as containers are filled in before, and written with the record (ADR 0043). */
    default void writeLines(Saving<E> saving) {}

    /**
     * After: tells others, by the outbox or by the save of another record. In the same transaction, so a failure here saves nothing.
     * The record itself has been checked and must stay as it is.
     */
    default void after(Saving<E> saving) {}

    /** Before: says what is wrong with deleting the record, or asks about it, as {@link #check} does for a save. Changes nothing. */
    default void checkDelete(Saving<E> saving) {}

    /** After: tells others that the record is gone, in the same transaction. */
    default void afterDelete(Saving<E> saving) {}
}
