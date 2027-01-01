package cargopilot.backend.common.saving.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.trial.domain.model.DemoOrder;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/** ADR 0041. */
class StepOrderTest {
    private abstract static class Named implements OptStep<DemoOrder, BigDecimal> {
        @Override
        public LogicOption<BigDecimal> option() {
            return LogicOption.number(getClass().getSimpleName(), "0", "0", "1");
        }
    }

    private static class Money extends Named {}

    private static class Tax extends Named {
        @Override
        public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
            return List.of(Money.class);
        }
    }

    private static class Total extends Named {
        @Override
        public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
            return List.of(Tax.class);
        }
    }

    private static class Note extends Named {}

    private static class Chicken extends Named {
        @Override
        public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
            return List.of(Egg.class);
        }
    }

    private static class Egg extends Named {
        @Override
        public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
            return List.of(Chicken.class);
        }
    }

    private static final List<OptStep<DemoOrder, ?>> ALL = List.of(new Total(), new Tax(), new Note(), new Money());

    private static List<String> order(String... set) {
        return StepOrder.of(ALL, List.of(set)).stream().map(step -> step.option().name()).toList();
    }

    @Test
    void whatAStepNeedsRunsBeforeItInWhateverOrderTheyAreDeclaredOrSet() {
        assertThat(order()).containsExactly("Money", "Tax", "Total", "Note");
        assertThat(order("Note")).containsExactly("Note", "Money", "Tax", "Total");
        assertThat(order("Money", "Note", "Tax", "Total")).containsExactly("Money", "Note", "Tax", "Total");
        assertThat(order("Total", "Gone", "Note")).containsExactly("Money", "Tax", "Total", "Note");
    }

    @Test
    void theFirstThatIsTooEarlyIsNamed() {
        assertThat(StepOrder.wrongIn(ALL, List.of("Money", "Total"))).contains(new StepOrder.TooEarly("Total", "Tax"));
        assertThat(StepOrder.wrongIn(ALL, List.of("Note", "Money", "Tax", "Total"))).isEmpty();
        // The source may declare them in any order, which is no mistake of whoever sets one.
        assertThat(StepOrder.wrongIn(ALL, List.of())).isEmpty();
        assertThat(StepOrder.wrongIn(ALL, List.of("Note"))).isEmpty();
    }

    @Test
    void stepsThatCannotBePutIntoAnOrderAreFound() {
        StepOrder.requireComplete("order", ALL);
        assertThatThrownBy(() -> StepOrder.requireComplete("order", List.of(new Tax()))).hasMessage("the order has Tax without Money, which it needs");
        assertThatThrownBy(() -> StepOrder.requireComplete("order", List.of(new Chicken(), new Egg()))).hasMessage("steps need each other: [Chicken, Egg]");
        // An action names only what it asks again.
        assertThat(StepOrder.of(List.<OptStep<DemoOrder, ?>>of(new Tax()), List.of())).hasSize(1);
    }
}
