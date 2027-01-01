package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import java.util.List;

/** An action, each of whose steps is followed by what one call adds. */
public record AddedAction<E extends BaseEntity>(RecordAction<E> action, Additions<E> added) implements RecordAction<E> {
    @Override
    public String name() {
        return action.name();
    }

    @Override
    public SaveSteps<?, ?, E> steps() {
        return action.steps();
    }

    @Override
    public Object remember(E record) {
        return action.remember(record);
    }

    @Override
    public void change(Saving<E> saving) {
        action.change(saving);
        added.before().accept(saving);
    }

    @Override
    public void check(Saving<E> saving) {
        action.check(saving);
        added.check().accept(saving);
    }

    @Override
    public List<OptStep<E, ?>> options() {
        return action.options();
    }

    @Override
    public void after(Saving<E> saving) {
        action.after(saving);
        added.after().accept(saving);
    }
}
