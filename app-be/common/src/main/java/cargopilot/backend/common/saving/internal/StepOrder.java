package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.OptStep;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * In which order the steps of a record run (ADR 0041): as it was set for the company, then those that it does not name, as they are declared. A step that
 * another one {@link OptStep#needs} always runs before it, whatever was set, so that no order can make an amount wrong.
 */
public final class StepOrder {
    /** @param step runs before {@code needed}, which it needs. Both by the name of their option */
    public record TooEarly(String step, String needed) {}

    private StepOrder() {}

    /** @param set names of options. One that is not declared, for instance since a release took it away, is passed over */
    public static <E extends BaseEntity> List<OptStep<E, ?>> of(List<OptStep<E, ?>> declared, List<String> set) {
        var ordered = new LinkedHashSet<OptStep<E, ?>>();
        asSet(declared, set).forEach(step -> add(step, declared, ordered, new LinkedHashSet<>()));
        return List.copyOf(ordered);
    }

    /** The first thing that {@link #of} would have to put right. */
    public static <E extends BaseEntity> Optional<TooEarly> wrongIn(List<OptStep<E, ?>> declared, List<String> set) {
        // Only what was set can be wrong: those that it does not name come in an order that is right.
        var wanted = asSet(of(declared, List.of()), set);
        for (int i = 0; i < wanted.size(); i++) {
            var later = wanted.subList(i, wanted.size());
            var step = wanted.get(i);
            var needed = neededBy(step, declared).filter(later::contains).findFirst();
            if (needed.isPresent()) {
                return needed.map(one -> new TooEarly(nameOf(step), nameOf(one)));
            }
        }
        return Optional.empty();
    }

    /** @throws IllegalStateException when a step needs one that is not declared. An action may leave it out: the save did that part */
    public static <E extends BaseEntity> void requireComplete(String record, List<OptStep<E, ?>> declared) {
        for (var step : declared) {
            for (var needed : step.needs()) {
                if (declared.stream().noneMatch(needed::isInstance)) {
                    throw new IllegalStateException("the " + record + " has " + nameOf(step) + " without " + needed.getSimpleName() + ", which it needs");
                }
            }
        }
        of(declared, List.of());
    }

    private static <E extends BaseEntity> List<OptStep<E, ?>> asSet(List<OptStep<E, ?>> declared, List<String> set) {
        var named = set.stream().flatMap(name -> declared.stream().filter(step -> nameOf(step).equals(name)));
        return Stream.concat(named, declared.stream()).distinct().toList();
    }

    private static <E extends BaseEntity> void add(OptStep<E, ?> step, List<OptStep<E, ?>> declared, Set<OptStep<E, ?>> ordered, Set<OptStep<E, ?>> waiting) {
        if (ordered.contains(step)) {
            return;
        }
        if (!waiting.add(step)) {
            throw new IllegalStateException("steps need each other: " + new ArrayList<>(waiting).stream().map(StepOrder::nameOf).toList());
        }
        neededBy(step, declared).forEach(needed -> add(needed, declared, ordered, waiting));
        waiting.remove(step);
        ordered.add(step);
    }

    /** By the class, also where a proxy stands before the component. */
    private static <E extends BaseEntity> Stream<OptStep<E, ?>> neededBy(OptStep<E, ?> step, List<OptStep<E, ?>> declared) {
        return step.needs().stream().flatMap(needed -> declared.stream().filter(needed::isInstance));
    }

    private static String nameOf(OptStep<?, ?> step) {
        return step.option().name();
    }
}
