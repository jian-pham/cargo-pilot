package dev.cargopilot.common.saving;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.persistence.BaseEntity;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** One record on its way through the steps of a save. */
public final class Saving<E extends BaseEntity> {
    private final E record;
    private final Map<String, String> before;
    private final List<FieldError> wrong = new ArrayList<>();

    /** @param before the fields for rules as they are stored, or null for a new record */
    Saving(E record, Map<String, String> before) {
        this.record = record;
        this.before = before;
    }

    public E record() {
        return record;
    }

    /** Whether it is a new record. */
    public boolean added() {
        return before == null;
    }

    /** Refuses the save, once every check has had its say. The text is field.{code}. */
    public void wrong(String field, String code, Object... values) {
        wrong.add(FieldError.of(field, code, values));
    }

    void wrong(FieldError error) {
        wrong.add(error);
    }

    Map<String, String> before() {
        return before;
    }

    List<FieldError> allWrong() {
        return wrong;
    }
}
