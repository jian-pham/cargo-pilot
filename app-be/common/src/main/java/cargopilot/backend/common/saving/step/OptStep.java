package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.persistence.BaseEntity;
import java.util.List;

/**
 * Everything that one logic option does in the backend when a record is saved or deleted, in one class (ADR 0038). {@link cargopilot.backend.common.saving.RecordGate} calls it with the choice that
 * counts: what the record keeps when it is {@link cargopilot.backend.common.logic.KeepsChoices} and the option is kept, or was tried for it, else what the company chose.
 * List it in {@link SaveSteps#options}, or in {@link RecordAction#options} for an action. One that also changes what is read is a {@link ViewStep} too.
 *
 * <p>When several records need the same logic it moves to a class of its own, marked with {@link cargopilot.backend.common.logic.OptionLogic},
 * and each step only says which fields are meant.
 *
 * @param <T> the choices of the option
 */
public interface OptStep<E extends BaseEntity, T> {
    LogicOption<T> option();

    /**
     * The steps whose results this one reads, in {@link #when} or {@link #before}, such as the currency for a tax. They always run before it, whatever order was set
     * for a company (ADR 0041). Nothing else sees a missing one. In {@link #check} every step has filled in already, but one that asks
     * {@link Saving#isRefused} needs those that refuse what it cannot work with.
     */
    default List<Class<? extends OptStep<E, ?>>> needs() {
        return List.of();
    }

    /**
     * Whether this is a case for the step. When it answers false, nothing else of the step runs in this save (ADR 0039). Asked once, right before {@link #before},
     * so it sees what the steps before it filled in; for a deletion, right before {@link #checkDelete}. A {@link ViewStep} is asked for each record that is read.
     *
     * <p>Ask {@link Saving#record} for a fact, such as a currency or a country. Never for the user, the name of a company or the code of a branch. It makes no query
     * and changes nothing, and a field may still be missing. {@link Saving#stored} is null while a record is only read.
     */
    default boolean when(Saving<E> saving) {
        return true;
    }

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
