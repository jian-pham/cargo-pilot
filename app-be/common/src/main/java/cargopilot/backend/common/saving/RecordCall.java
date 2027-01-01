package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.internal.Additions;
import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import java.util.function.Consumer;

/** What {@link SaveCall} and {@link TableCall} share. The last methods are those of {@link RecordGate}. */
abstract class RecordCall<N, C, E extends BaseEntity, S> extends AddingCall<E, S> {
    RecordCall(RecordGate gate, Additions<E> added) {
        super(gate, added);
    }

    /** Those of the record, with what was added. */
    abstract SaveSteps<N, C, E> steps();

    /** Before a record is deleted: refuses or asks, as {@link #check} does. */
    public S checkDelete(Consumer<Saving<E>> step) {
        return with(added.addCheckDelete(step));
    }

    /** After a record is deleted, in the same transaction. */
    public S afterDelete(Consumer<Saving<E>> step) {
        return with(added.addAfterDelete(step));
    }

    public E create(N body) {
        return gate.create(steps(), body);
    }

    public <R> R create(N body, Answers<E, R> answers) {
        return gate.create(steps(), body, answers);
    }

    public E update(long id, int version, C body) {
        return gate.update(steps(), id, version, body);
    }

    public <R> R update(long id, int version, C body, Answers<E, R> answers) {
        return gate.update(steps(), id, version, body, answers);
    }

    public void delete(long id, int version) {
        gate.delete(steps(), id, version);
    }
}
