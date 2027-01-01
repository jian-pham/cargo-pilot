package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.persistence.BaseEntity;
import java.util.List;
import java.util.function.Consumer;

/** What {@link RecordAction#of} makes. */
record ChangeAction<E extends BaseEntity>(String name, SaveSteps<?, ?, E> steps, Consumer<Saving<E>> how, List<OptStep<E, ?>> options) implements RecordAction<E> {
    @Override
    public void change(Saving<E> saving) {
        how.accept(saving);
    }
}
