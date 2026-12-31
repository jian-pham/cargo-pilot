package cargopilot.backend.common.saving;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.persistence.BaseEntity;

/**
 * Everything that one logic option does in the backend when a record is saved or deleted, in one class (ADR 0038). {@link Saves} calls it with what the
 * company chose, or with what the record keeps when it is {@link cargopilot.backend.common.logic.KeepsChoices}. List it in {@link SaveSteps#options}.
 *
 * @param <T> the choices of the option
 */
public interface OptStep<E extends BaseEntity, T> {
    LogicOption<T> option();

    /** Before: fills in and works out. After {@link SaveSteps#calculate}, and before anything is checked. */
    default void before(T choice, Saving<E> saving) {}

    /** Before: refuses with {@link Saving#wrong} or asks with {@link Saving#warn}. Changes nothing. */
    default void check(T choice, Saving<E> saving) {}

    /** After: in the same transaction. The record itself stays as it is. */
    default void after(T choice, Saving<E> saving) {}

    /** Before the record is deleted, alone or in a table: refuses or asks, as {@link #check} does. Changes nothing. */
    default void checkDelete(T choice, Saving<E> saving) {}

    /** After the record is deleted, in the same transaction. */
    default void afterDelete(T choice, Saving<E> saving) {}
}
