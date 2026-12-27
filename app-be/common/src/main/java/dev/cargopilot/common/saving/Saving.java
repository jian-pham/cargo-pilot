package dev.cargopilot.common.saving;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.persistence.BaseEntity;
import java.util.ArrayList;
import java.util.List;

/** One record on its way through the steps of a save. */
public final class Saving<E extends BaseEntity> {
    private final E record;
    private final boolean added;
    private final List<FieldError> wrong = new ArrayList<>();

    Saving(E record, boolean added) {
        this.record = record;
        this.added = added;
    }

    public E record() {
        return record;
    }

    /** Whether it is a new record. */
    public boolean added() {
        return added;
    }

    /** Refuses the save, once every check has had its say. The text is field.{code}. */
    public void wrong(String field, String code, Object... values) {
        wrong.add(FieldError.of(field, code, values));
    }

    List<FieldError> allWrong() {
        return wrong;
    }
}
