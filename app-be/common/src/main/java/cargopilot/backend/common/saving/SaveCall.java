package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.internal.AddedSteps;
import cargopilot.backend.common.saving.internal.Additions;
import cargopilot.backend.common.saving.step.SaveSteps;

/** A save with logic of its caller, from {@link RecordGate#with(SaveSteps)}. */
public final class SaveCall<N, C, E extends BaseEntity> extends RecordCall<N, C, E, SaveCall<N, C, E>> {
    private final SaveSteps<N, C, E> steps;

    SaveCall(RecordGate gate, SaveSteps<N, C, E> steps, Additions<E> added) {
        super(gate, added);
        this.steps = steps;
    }

    @Override
    SaveCall<N, C, E> with(Additions<E> added) {
        return new SaveCall<>(gate, steps, added);
    }

    @Override
    SaveSteps<N, C, E> steps() {
        return new AddedSteps<>(steps, added);
    }
}
