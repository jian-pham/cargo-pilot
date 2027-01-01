package cargopilot.backend.common.saving;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.internal.StepOrder;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;

/** Every record whose options can be put into another order (ADR 0041), by {@link SaveSteps#name}. One with a single option has none. */
@Component
public class StepOrders implements SmartInitializingSingleton {
    private static final String TOO_EARLY = "stepTooEarly";

    /**
     * @param record such as "demo order"
     * @param steps in the order in which they run
     */
    public record RecordOrder(String record, List<Step> steps) {}

    /**
     * @param option its name
     * @param needs the options that always run before it
     */
    public record Step(String option, List<String> needs) {}

    /** Asked for when all exist: the steps of a tenant, which save an order, are among them. */
    private final ObjectProvider<SaveSteps<?, ?, ?>> all;
    private final Map<String, List<? extends OptStep<?, ?>>> byRecord = new TreeMap<>();

    StepOrders(ObjectProvider<SaveSteps<?, ?, ?>> all) {
        this.all = all;
    }

    /** The application does not start with steps that cannot be put into an order. */
    @Override
    public void afterSingletonsInstantiated() {
        all.forEach(this::add);
    }

    private <E extends BaseEntity> void add(SaveSteps<?, ?, E> steps) {
        StepOrder.requireComplete(steps.name(), steps.options());
        if (steps.options().size() > 1 && byRecord.put(steps.name(), steps.options()) != null) {
            throw new IllegalStateException("two records with options are called " + steps.name());
        }
    }

    /** @param set by the record, the names of options */
    public List<RecordOrder> show(Map<String, List<String>> set) {
        return byRecord.entrySet().stream().map(one -> new RecordOrder(one.getKey(), stepsOf(one.getValue(), set.getOrDefault(one.getKey(), List.of())))).toList();
    }

    @SuppressWarnings("unchecked")
    private static <E extends BaseEntity> List<Step> stepsOf(List<? extends OptStep<?, ?>> declared, List<String> set) {
        var ordered = StepOrder.of((List<OptStep<E, ?>>) declared, set);
        return ordered.stream().map(step -> new Step(step.option().name(),
                ordered.stream().filter(other -> step.needs().stream().anyMatch(needed -> needed.isInstance(other))).map(other -> other.option().name()).toList())).toList();
    }

    /** Everything that is wrong with what was sent, at orders.{record}. */
    public List<FieldError> problemsOf(Map<String, List<String>> set) {
        return set.keySet().stream().sorted().flatMap(record -> problemOf(record, set.get(record)).stream()).toList();
    }

    @SuppressWarnings("unchecked")
    private <E extends BaseEntity> Optional<FieldError> problemOf(String record, List<String> set) {
        String field = "orders." + record;
        var declared = (List<OptStep<E, ?>>) byRecord.get(record);
        if (declared == null || set == null || new HashSet<>(set).size() != set.size() || !declared.stream().map(step -> step.option().name()).toList().containsAll(set)) {
            return Optional.of(FieldError.of(field, FieldError.INVALID));
        }
        return StepOrder.wrongIn(declared, set).map(wrong -> FieldError.of(field, TOO_EARLY, wrong.step(), wrong.needed()));
    }
}
