package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.persistence.BaseEntity;

/**
 * What a logic option changes in the answer when a record is read, alone or as a row of a list (ADR 0039). Implemented by its {@link OptStep}, so an option stays in
 * one class; {@link cargopilot.backend.common.saving.RecordGate#view} calls it with the choice that counts for a save too, and only when {@link OptStep#when} is true of the record as it is stored.
 *
 * <p>A field that is hidden here comes back empty from the form. The {@code before} of the same step must put the stored value back, or saving deletes it.
 * Hiding is no protection: the history still shows the value.
 *
 * @param <R> the answer. The same type wherever this kind of record is viewed
 * @param <T> the choices of the option
 */
public interface ViewStep<E extends BaseEntity, R, T> {
    /**
     * Makes no query, because it runs for each row: what it needs is loaded once for the whole list, by the service.
     *
     * @param record never changed here
     * @param answer as the steps before this one left it
     * @return the answer to show
     */
    R view(T choice, E record, R answer);
}
