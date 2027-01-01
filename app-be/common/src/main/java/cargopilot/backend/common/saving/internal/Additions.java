package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.Saving;
import java.util.function.Consumer;

/** What one call adds to the steps of its record (ADR 0042). It is never changed: each method answers another one, so a call can be kept and used again. */
public record Additions<E extends BaseEntity>(
        Consumer<Saving<E>> before, Consumer<Saving<E>> check, Consumer<Saving<E>> after, Consumer<Saving<E>> checkDelete, Consumer<Saving<E>> afterDelete) {
    public static <E extends BaseEntity> Additions<E> none() {
        return new Additions<>(saving -> {}, saving -> {}, saving -> {}, saving -> {}, saving -> {});
    }

    public Additions<E> addBefore(Consumer<Saving<E>> step) {
        return new Additions<>(before.andThen(step), check, after, checkDelete, afterDelete);
    }

    public Additions<E> addCheck(Consumer<Saving<E>> step) {
        return new Additions<>(before, check.andThen(step), after, checkDelete, afterDelete);
    }

    public Additions<E> addAfter(Consumer<Saving<E>> step) {
        return new Additions<>(before, check, after.andThen(step), checkDelete, afterDelete);
    }

    public Additions<E> addCheckDelete(Consumer<Saving<E>> step) {
        return new Additions<>(before, check, after, checkDelete.andThen(step), afterDelete);
    }

    public Additions<E> addAfterDelete(Consumer<Saving<E>> step) {
        return new Additions<>(before, check, after, checkDelete, afterDelete.andThen(step));
    }
}
