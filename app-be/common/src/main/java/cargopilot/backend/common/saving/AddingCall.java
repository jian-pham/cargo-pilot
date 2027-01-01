package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.internal.Additions;
import cargopilot.backend.common.saving.step.Saving;
import java.util.function.Consumer;

/**
 * Logic that one method of a service adds to a save (ADR 0042). Each kind can be added several times and runs in the order in which it is written.
 * It runs after the same step of the record and before the options, and cannot leave out what the record, the company or the system administrator checks.
 *
 * @param <S> the kind of call
 */
abstract class AddingCall<E extends BaseEntity, S> {
    final RecordGate gate;
    final Additions<E> added;

    AddingCall(RecordGate gate, Additions<E> added) {
        this.gate = gate;
        this.added = added;
    }

    abstract S with(Additions<E> added);

    /** Before: fills in and works out. A field may still be missing or wrong, because nothing is checked yet. */
    public S before(Consumer<Saving<E>> step) {
        return with(added.addBefore(step));
    }

    /** Before: refuses with {@link Saving#wrong} or asks with {@link Saving#warn}, and is told together with what else is wrong. Changes nothing. An option that asks
     * {@link Saving#isRefused} says nothing when this has refused. */
    public S check(Consumer<Saving<E>> step) {
        return with(added.addCheck(step));
    }

    /** After: saves another record or tells others, in the same transaction. The record has its id, and stays as it is. Not for a deletion. */
    public S after(Consumer<Saving<E>> step) {
        return with(added.addAfter(step));
    }
}
