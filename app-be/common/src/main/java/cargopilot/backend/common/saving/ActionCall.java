package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.internal.AddedAction;
import cargopilot.backend.common.saving.internal.Additions;
import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.saving.step.RecordAction;

/** An action with logic of its caller, from {@link RecordGate#with(RecordAction)}. Here {@link #before} runs when the action has changed the record. */
public final class ActionCall<E extends BaseEntity> extends AddingCall<E, ActionCall<E>> {
    private final RecordAction<E> action;

    ActionCall(RecordGate gate, RecordAction<E> action, Additions<E> added) {
        super(gate, added);
        this.action = action;
    }

    @Override
    ActionCall<E> with(Additions<E> added) {
        return new ActionCall<>(gate, action, added);
    }

    public E run(long id, int version) {
        return gate.run(new AddedAction<>(action, added), id, version);
    }

    public <R> R run(long id, int version, Answers<E, R> answers) {
        return gate.run(new AddedAction<>(action, added), id, version, answers);
    }
}
