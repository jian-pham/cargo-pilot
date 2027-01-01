package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.persistence.BaseEntity;
import java.util.List;
import java.util.function.Consumer;

/**
 * An action that changes the state of a stored record, such as confirm, issue or cancel (ADR 0039). {@link cargopilot.backend.common.saving.RecordGate#run} calls it in the order of every save:
 * version, change, options, checks, write, after. {@link #of} makes one from a lambda; one with checks of its own is a class and a component, as {@link SaveSteps} are.
 *
 * <p>The steps of the record's save do not run: neither calculate, check, after nor its options. What the action changes, it checks itself.
 *
 * <p>What the system administrator and the company set counts only for what the action itself brings about. Nobody types here, and an old record that breaks a newer
 * rule must still be cancelled:
 * <ul>
 * <li>A rule that refuses or warns counts when it was not met before the action and is met after it. So an action is no way around a rule.</li>
 * <li>A field that the company requires, and one with a choice list, count when the action changes or empties it.</li>
 * <li>A rule never fills in a field.</li>
 * </ul>
 */
public interface RecordAction<E extends BaseEntity> {
    /**
     * An action that only changes the record.
     *
     * @param name a verb for the log
     * @param change as {@link #change}
     * @param options as {@link #options}, in the order in which they run
     */
    @SafeVarargs
    static <E extends BaseEntity> RecordAction<E> of(String name, SaveSteps<?, ?, E> steps, Consumer<Saving<E>> change, OptStep<E, ?>... options) {
        return new ChangeAction<>(name, steps, change, List.of(options));
    }

    /** A verb for the log, such as "confirm". */
    String name();

    /** Of the record: its name, its store, how it is found and locked, its fields for rules, and what it keeps. */
    SaveSteps<?, ?, E> steps();

    /** What {@link #check} and {@link #after} must know of the record as it was, such as its state. They read it with {@link Saving#stored}. */
    default Object remember(E record) {
        return null;
    }

    /** Before: changes the record. When its state does not allow the action, throw a {@code Problem} before anything is changed, or say it in {@link #check}. */
    void change(Saving<E> saving);

    /** Before: says everything that is wrong, with {@link Saving#wrong}, or asks with {@link Saving#warn}. The record is changed by now: its old state is in {@link Saving#stored}. */
    default void check(Saving<E> saving) {}

    /**
     * What companies do differently in this action, in the order in which they run. One that is kept by the record must be named by the steps of its save too,
     * in {@link SaveSteps#options} or {@link SaveSteps#keeps}, or the action is refused: a new record would not have it.
     */
    default List<OptStep<E, ?>> options() {
        return List.of();
    }

    /** After: tells others, in the same transaction. The record itself stays as it is. */
    default void after(Saving<E> saving) {}
}
