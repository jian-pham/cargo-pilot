package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.KeepsChoices;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.ViewStep;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** Runs the steps of the logic options, each with the choice that counts for the record. */
public class OptSteps {
    private final CompanyLogic logic;

    public OptSteps(CompanyLogic logic) {
        this.logic = logic;
    }

    /** A new record keeps the choices of today, of every option that its steps name. Those that whoever made it gave win: a trial, or a copy of another record. */
    public <E extends BaseEntity> void keepChoices(SaveSteps<?, ?, E> steps, SavingRecord<E> saving) {
        if (saving.added() && saving.record() instanceof KeepsChoices record) {
            var choices = new HashMap<String, String>();
            if (record.getChoices() != null) {
                choices.putAll(record.getChoices());
            }
            keptBy(steps).forEach(option -> choices.computeIfAbsent(option.name(), name -> today(option)));
            record.keepChoices(Map.copyOf(choices));
        }
    }

    /**
     * The choice that counts for the record, of every option that its save reads, by the name of the option. One that it keeps is told as it is kept, also when this version does not know it:
     * only a save stops there.
     */
    public <E extends BaseEntity> Map<String, String> choicesOf(SaveSteps<?, ?, E> steps, E record) {
        var choices = new TreeMap<String, String>();
        Stream.concat(steps.options().stream().<LogicOption<?>>map(OptStep::option), steps.keeps().stream()).forEach(option -> choices.put(option.name(), written(option, record)));
        return choices;
    }

    /**
     * Refuses a save whose screen was drawn with another choice than the one that counts, or without one where the steps ask for all.
     *
     * @param seen by the user. An option that is not in it is not compared
     */
    public <E extends BaseEntity> void requireSeen(SaveSteps<?, ?, E> steps, E record, Map<String, String> seen) {
        if (seen.isEmpty() && !steps.needsSeenChoices()) {
            return;
        }
        var counting = choicesOf(steps, record);
        var missing = counting.keySet().stream().filter(name -> !seen.containsKey(name)).toList();
        if (steps.needsSeenChoices() && !missing.isEmpty()) {
            throw Problem.of(CommonError.SETTINGS_MISSING, "the screen did not say what it saw of " + String.join(", ", missing));
        }
        var changed = counting.entrySet().stream().filter(one -> seen.containsKey(one.getKey()) && !one.getValue().equals(seen.get(one.getKey())))
                .map(one -> one.getKey() + " was " + seen.get(one.getKey()) + " and is " + one.getValue()).toList();
        if (!changed.isEmpty()) {
            throw Problem.of(CommonError.SETTINGS_CHANGED, String.join(", ", changed));
        }
    }

    private static <E extends BaseEntity> Stream<LogicOption<?>> keptBy(SaveSteps<?, ?, E> steps) {
        return Stream.concat(steps.options().stream().<LogicOption<?>>map(OptStep::option), steps.keeps().stream()).filter(LogicOption::isKept);
    }

    private <T> String today(LogicOption<T> option) {
        return option.write(logic.get(option));
    }

    /** Otherwise no new record would have the choice, and the default of the product would count without a word. */
    public <E extends BaseEntity> void requireKept(RecordAction<E> action, E record) {
        if (!(record instanceof KeepsChoices)) {
            return;
        }
        var kept = keptBy(action.steps()).map(LogicOption::name).toList();
        action.options().stream().<LogicOption<?>>map(OptStep::option).filter(option -> option.isKept() && !kept.contains(option.name())).findFirst().ifPresent(option -> {
            throw new IllegalStateException("a new " + action.steps().name() + " does not keep " + option + ", which " + action.name() + " needs: name it in keeps() of its steps");
        });
    }

    public <E extends BaseEntity> void before(SaveSteps<?, ?, E> steps, SavingRecord<E> saving) {
        inOrder(steps, steps.options()).forEach(step -> begin(step, saving).before(saving));
    }

    /** Only those of the action. */
    public <E extends BaseEntity> void before(RecordAction<E> action, SavingRecord<E> saving) {
        inOrder(action.steps(), action.options()).forEach(step -> begin(step, saving).before(saving));
    }

    /** As it was set for the company. The later steps of the save follow it, because they take what ran before. */
    private <E extends BaseEntity> List<OptStep<E, ?>> inOrder(SaveSteps<?, ?, E> steps, List<OptStep<E, ?>> declared) {
        return declared.size() < 2 ? declared : StepOrder.of(declared, logic.orderOf(steps.name()));
    }

    public <E extends BaseEntity> void check(SavingRecord<E> saving) {
        saving.options().forEach(option -> option.check(saving));
    }

    public <E extends BaseEntity> void after(SavingRecord<E> saving) {
        saving.options().forEach(option -> option.after(saving));
    }

    public <E extends BaseEntity> void checkDelete(SaveSteps<?, ?, E> steps, SavingRecord<E> saving) {
        inOrder(steps, steps.options()).forEach(step -> begin(step, saving).checkDelete(saving));
    }

    public <E extends BaseEntity> void afterDelete(SavingRecord<E> saving) {
        saving.options().forEach(option -> option.afterDelete(saving));
    }

    /** The choice comes first: one that this version does not know stops the save, also where the step would not act. */
    private <E extends BaseEntity, T> OptRun<E, T> begin(OptStep<E, T> step, SavingRecord<E> saving) {
        T choice = choice(step, saving.record());
        var option = new OptRun<>(step, choice, step.when(saving));
        saving.options().add(option);
        return option;
    }

    /** @param answers one for each record, in their order */
    public <E extends BaseEntity, R> List<R> view(SaveSteps<?, ?, E> steps, List<E> records, List<R> answers) {
        var views = inOrder(steps, steps.options()).stream().filter(step -> step instanceof ViewStep<?, ?, ?>).toList();
        return IntStream.range(0, records.size()).<R>mapToObj(i -> view(views, records.get(i), answers.get(i))).toList();
    }

    private <E extends BaseEntity, R> R view(List<OptStep<E, ?>> views, E record, R answer) {
        // Nothing is remembered: that may ask the database, for each row.
        var viewed = SavingRecord.viewed(record);
        R shown = answer;
        for (var step : views) {
            shown = view(step, viewed, shown);
        }
        return shown;
    }

    /** Both interfaces are of one class, and speak of the same record and the same choices. */
    @SuppressWarnings("unchecked")
    private <E extends BaseEntity, R, T> R view(OptStep<E, T> step, SavingRecord<E> viewed, R answer) {
        T choice = choice(step, viewed.record());
        return step.when(viewed) ? ((ViewStep<E, R, T>) step).view(choice, viewed.record(), answer) : answer;
    }

    private <E extends BaseEntity, T> T choice(OptStep<E, T> step, E record) {
        var option = step.option();
        return countsFor(option, record) instanceof KeepsChoices kept ? option.keptBy(kept) : logic.get(option);
    }

    private <E extends BaseEntity, T> String written(LogicOption<T> option, E record) {
        return countsFor(option, record) instanceof KeepsChoices kept ? kept.getChoices().getOrDefault(option.name(), option.write(option.initial())) : today(option);
    }

    /** The record, when it says which choice counts, or null when that is the one of today. */
    private static KeepsChoices countsFor(LogicOption<?> option, BaseEntity record) {
        return record instanceof KeepsChoices kept && (option.isKept() || kept.isTried(option)) ? kept : null;
    }
}
