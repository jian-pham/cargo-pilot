package cargopilot.backend.common.saving.step;

import cargopilot.backend.common.persistence.BaseEntity;

/** One record on its way through the steps of a save, as a step sees it. */
public interface Saving<E extends BaseEntity> {
    E record();

    /** Whether it is a new record. */
    boolean added();

    /** What {@link SaveSteps#remember} answered before the record was changed. Null for a new record. */
    <T> T stored(Class<T> type);

    /** Refuses the save, once every check has had its say. The text is field.{code}. */
    void wrong(String field, String code, Object... values);

    /** Asks the user before it is saved, when nothing is refused. The text is field.{code}, and the caller accepts it by that code. */
    void warn(String field, String code, Object... values);

    /** Whether something was refused so far. A check that is slow, or needs what is right already, can stop here. */
    boolean isRefused();
}
