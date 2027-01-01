package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.persistence.BaseEntity;
import java.util.List;

/**
 * Makes what the caller gets of a record. {@link cargopilot.backend.common.saving.RecordGate} asks it after a save and when records are read, and then lets the options hide their part.
 * A mapper is enough for a record that is told as it is: {@code mapper::toResponse}. One that needs more, such as the name of a customer, has a class of its own.
 *
 * @param <R> one type for each kind of record, that of its {@link ViewStep}s
 */
@FunctionalInterface
public interface Answers<E extends BaseEntity, R> {
    R one(E record);

    /** In their order. Replace it when something is loaded for them, so that it is one query for the whole list. */
    default List<R> all(List<E> records) {
        return records.stream().<R>map(this::one).toList();
    }
}
