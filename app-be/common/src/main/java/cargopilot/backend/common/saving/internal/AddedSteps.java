package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import java.util.List;

/** The steps of a record, each followed by what one call adds. All else is asked of the record's own steps; {@code AdditionsTest} fails when a method is missing here. */
public class AddedSteps<N, C, E extends BaseEntity> implements SaveSteps<N, C, E> {
    private final SaveSteps<N, C, E> steps;
    private final Additions<E> added;

    public AddedSteps(SaveSteps<N, C, E> steps, Additions<E> added) {
        this.steps = steps;
        this.added = added;
    }

    @Override
    public String name() {
        return steps.name();
    }

    @Override
    public RecordStore<E, Long> repository() {
        return steps.repository();
    }

    @Override
    public RecordFields<E> fields() {
        return steps.fields();
    }

    @Override
    public E find(long id) {
        return steps.find(id);
    }

    @Override
    public Object remember(E record) {
        return steps.remember(record);
    }

    @Override
    public E create(N body) {
        return steps.create(body);
    }

    @Override
    public void change(E record, C body) {
        steps.change(record, body);
    }

    @Override
    public void calculate(Saving<E> saving) {
        steps.calculate(saving);
        added.before().accept(saving);
    }

    @Override
    public void check(Saving<E> saving) {
        steps.check(saving);
        added.check().accept(saving);
    }

    @Override
    public List<OptStep<E, ?>> options() {
        return steps.options();
    }

    @Override
    public List<LogicOption<?>> keeps() {
        return steps.keeps();
    }

    @Override
    public boolean needsSeenChoices() {
        return steps.needsSeenChoices();
    }

    @Override
    public void writeLines(Saving<E> saving) {
        steps.writeLines(saving);
    }

    @Override
    public void after(Saving<E> saving) {
        steps.after(saving);
        added.after().accept(saving);
    }

    @Override
    public void checkDelete(Saving<E> saving) {
        steps.checkDelete(saving);
        added.checkDelete().accept(saving);
    }

    @Override
    public void afterDelete(Saving<E> saving) {
        steps.afterDelete(saving);
        added.afterDelete().accept(saving);
    }
}
