package cargopilot.backend.common.saving;

import cargopilot.backend.common.logic.KeepsChoices;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.persistence.BaseEntity;

/** Runs the steps of the logic options, each with the choice that counts for the record. */
class OptSteps {
    private final CompanyLogic logic;

    OptSteps(CompanyLogic logic) {
        this.logic = logic;
    }

    <E extends BaseEntity> void before(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.options().forEach(step -> before(step, saving));
    }

    <E extends BaseEntity> void check(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.options().forEach(step -> check(step, saving));
    }

    <E extends BaseEntity> void after(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.options().forEach(step -> after(step, saving));
    }

    <E extends BaseEntity> void checkDelete(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.options().forEach(step -> checkDelete(step, saving));
    }

    <E extends BaseEntity> void afterDelete(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.options().forEach(step -> afterDelete(step, saving));
    }

    private <E extends BaseEntity, T> void before(OptStep<E, T> step, Saving<E> saving) {
        step.before(choice(step, saving), saving);
    }

    private <E extends BaseEntity, T> void check(OptStep<E, T> step, Saving<E> saving) {
        step.check(choice(step, saving), saving);
    }

    private <E extends BaseEntity, T> void after(OptStep<E, T> step, Saving<E> saving) {
        step.after(choice(step, saving), saving);
    }

    private <E extends BaseEntity, T> void checkDelete(OptStep<E, T> step, Saving<E> saving) {
        step.checkDelete(choice(step, saving), saving);
    }

    private <E extends BaseEntity, T> void afterDelete(OptStep<E, T> step, Saving<E> saving) {
        step.afterDelete(choice(step, saving), saving);
    }

    private <E extends BaseEntity, T> T choice(OptStep<E, T> step, Saving<E> saving) {
        return saving.record() instanceof KeepsChoices record ? step.option().keptBy(record) : logic.get(step.option());
    }
}
