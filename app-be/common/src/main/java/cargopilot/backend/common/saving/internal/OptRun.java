package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;

/**
 * One option in one save. The choice and the condition are found once and count until its end, whatever the later steps or the system administrator change meanwhile.
 *
 * @param acts what {@link OptStep#when} answered
 */
public record OptRun<E extends BaseEntity, T>(OptStep<E, T> step, T choice, boolean acts) {
    void before(Saving<E> saving) {
        if (acts) {
            step.before(choice, saving);
        }
    }

    void check(Saving<E> saving) {
        if (acts) {
            step.check(choice, saving);
        }
    }

    void after(Saving<E> saving) {
        if (acts) {
            step.after(choice, saving);
        }
    }

    void checkDelete(Saving<E> saving) {
        if (acts) {
            step.checkDelete(choice, saving);
        }
    }

    void afterDelete(Saving<E> saving) {
        if (acts) {
            step.afterDelete(choice, saving);
        }
    }
}
