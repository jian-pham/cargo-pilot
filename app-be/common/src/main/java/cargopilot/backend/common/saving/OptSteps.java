package cargopilot.backend.common.saving;

import cargopilot.backend.common.logic.KeepsChoices;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.persistence.BaseEntity;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/** Runs the steps of the logic options, each with the choice that counts for the record. */
class OptSteps {
    private final CompanyLogic logic;

    OptSteps(CompanyLogic logic) {
        this.logic = logic;
    }

    /** A new record keeps the choices of today, of every option that its steps name. Those that whoever made it gave win: a trial, or a copy of another record. */
    <E extends BaseEntity> void keepChoices(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        if (saving.added() && saving.record() instanceof KeepsChoices record) {
            var choices = new HashMap<String, String>();
            if (record.getChoices() != null) {
                choices.putAll(record.getChoices());
            }
            keptBy(steps).forEach(option -> choices.computeIfAbsent(option.name(), name -> today(option)));
            record.keepChoices(Map.copyOf(choices));
        }
    }

    private static <E extends BaseEntity> Stream<LogicOption<?>> keptBy(SaveSteps<?, ?, E> steps) {
        return Stream.concat(steps.options().stream().<LogicOption<?>>map(OptStep::option), steps.keeps().stream()).filter(LogicOption::isKept);
    }

    private <T> String today(LogicOption<T> option) {
        return option.write(logic.get(option));
    }

    /** Otherwise no new record would have the choice, and the default of the product would count without a word. */
    <E extends BaseEntity> void requireKept(RecordAction<E> action, E record) {
        if (!(record instanceof KeepsChoices)) {
            return;
        }
        var kept = keptBy(action.steps()).map(LogicOption::name).toList();
        action.options().stream().<LogicOption<?>>map(OptStep::option).filter(option -> option.isKept() && !kept.contains(option.name())).findFirst().ifPresent(option -> {
            throw new IllegalStateException("a new " + action.steps().name() + " does not keep " + option + ", which " + action.name() + " needs: name it in keeps() of its steps");
        });
    }

    <E extends BaseEntity> void before(List<OptStep<E, ?>> steps, Saving<E> saving) {
        steps.forEach(step -> begin(step, saving).before(saving));
    }

    <E extends BaseEntity> void check(Saving<E> saving) {
        saving.options().forEach(option -> option.check(saving));
    }

    <E extends BaseEntity> void after(Saving<E> saving) {
        saving.options().forEach(option -> option.after(saving));
    }

    <E extends BaseEntity> void checkDelete(List<OptStep<E, ?>> steps, Saving<E> saving) {
        steps.forEach(step -> begin(step, saving).checkDelete(saving));
    }

    <E extends BaseEntity> void afterDelete(Saving<E> saving) {
        saving.options().forEach(option -> option.afterDelete(saving));
    }

    /** The choice comes first: one that this version does not know stops the save, also where the step would not act. */
    private <E extends BaseEntity, T> OptRun<E, T> begin(OptStep<E, T> step, Saving<E> saving) {
        T choice = choice(step, saving.record());
        var option = new OptRun<>(step, choice, step.when(saving));
        saving.options().add(option);
        return option;
    }

    <E extends BaseEntity, R> R view(SaveSteps<?, ?, E> steps, E record, R answer) {
        // Nothing is remembered: that may ask the database, for each row.
        var viewed = Saving.viewed(record);
        R shown = answer;
        for (var step : steps.options()) {
            if (step instanceof ViewStep<?, ?, ?>) {
                shown = view(step, viewed, shown);
            }
        }
        return shown;
    }

    /** Both interfaces are of one class, and speak of the same record and the same choices. */
    @SuppressWarnings("unchecked")
    private <E extends BaseEntity, R, T> R view(OptStep<E, T> step, Saving<E> viewed, R answer) {
        T choice = choice(step, viewed.record());
        return step.when(viewed) ? ((ViewStep<E, R, T>) step).view(choice, viewed.record(), answer) : answer;
    }

    private <E extends BaseEntity, T> T choice(OptStep<E, T> step, E record) {
        var option = step.option();
        return record instanceof KeepsChoices kept && (option.isKept() || kept.isTried(option)) ? option.keptBy(kept) : logic.get(option);
    }
}
