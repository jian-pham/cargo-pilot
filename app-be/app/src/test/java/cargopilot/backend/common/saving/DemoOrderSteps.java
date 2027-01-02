package cargopilot.backend.common.saving;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.step.ViewStep;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoOrderLine;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiConsumer;
import java.util.function.Consumer;
import java.util.function.Predicate;

/** Steps of a test on a real table whose records keep their choices. The body is the number of a new order, and the note of a stored one. */
class DemoOrderSteps implements SaveSteps<String, String, DemoOrder> {
    enum Way { SLOW, FAST }

    final RecordStore<DemoOrder, Long> store;
    final List<OptStep<DemoOrder, ?>> options = new ArrayList<>();
    final List<LogicOption<?>> keeps = new ArrayList<>();
    Map<String, String> given = Map.of();
    boolean needsSeenChoices;
    RecordFields<DemoOrder> fields = RecordFields.none();
    Consumer<Saving<DemoOrder>> after = saving -> {};

    DemoOrderSteps(RecordStore<DemoOrder, Long> store) {
        this.store = store;
    }

    @Override
    public String name() {
        return "test order";
    }

    @Override
    public RecordStore<DemoOrder, Long> repository() {
        return store;
    }

    @Override
    public RecordFields<DemoOrder> fields() {
        return fields;
    }

    @Override
    public DemoOrder create(String number) {
        var order = new DemoOrder(given);
        order.setNumber(number);
        order.setCustomer("Delta");
        order.setCity("Hanoi");
        order.setCurrency("CAD");
        order.setRate(BigDecimal.ONE);
        var line = new DemoOrderLine(order);
        line.setDescription("Freight");
        line.setAmount(new BigDecimal("100.00"));
        line.setVatPercent(BigDecimal.ZERO);
        order.getLines().add(line);
        order.addUp(BigDecimal.ZERO, BigDecimal.ZERO, "CAD");
        return order;
    }

    @Override
    public void change(DemoOrder order, String note) {
        order.setNote(note);
    }

    @Override
    public List<OptStep<DemoOrder, ?>> options() {
        return options;
    }

    @Override
    public List<LogicOption<?>> keeps() {
        return keeps;
    }

    @Override
    public boolean needsSeenChoices() {
        return needsSeenChoices;
    }

    @Override
    public void after(Saving<DemoOrder> saving) {
        after.accept(saving);
    }

    /** What a company chose, by the name of the option. */
    static class Chosen extends HashMap<String, String> implements CompanyLogic {
        List<String> order = List.of();

        @Override
        public <T> T get(LogicOption<T> option) {
            String value = get(option.name());
            return value == null ? option.initial() : option.read(value).orElseThrow(() -> new IllegalStateException("unknown " + value));
        }

        @Override
        public Map<String, String> chosen(String tenant) {
            return this;
        }

        @Override
        public List<String> orderOf(String record) {
            return record.equals("test order") ? order : List.of();
        }

        @Override
        public String countryOf(String tenant) {
            return "CA";
        }
    }

    /** Writes down each of its steps with the choice that it got. */
    static class Step<T> implements OptStep<DemoOrder, T>, ViewStep<DemoOrder, String, T> {
        final LogicOption<T> option;
        final List<String> ran;
        Predicate<Saving<DemoOrder>> when = saving -> true;
        BiConsumer<T, Saving<DemoOrder>> before = (choice, saving) -> {};

        Step(LogicOption<T> option, List<String> ran) {
            this.option = option;
            this.ran = ran;
        }

        private void says(String step, T choice) {
            ran.add(option.name() + " " + step + " " + option.write(choice));
        }

        @Override
        public LogicOption<T> option() {
            return option;
        }

        @Override
        public boolean when(Saving<DemoOrder> saving) {
            ran.add(option.name() + " when");
            return when.test(saving);
        }

        @Override
        public void before(T choice, Saving<DemoOrder> saving) {
            says("before", choice);
            before.accept(choice, saving);
        }

        @Override
        public void check(T choice, Saving<DemoOrder> saving) {
            says("check", choice);
        }

        @Override
        public void after(T choice, Saving<DemoOrder> saving) {
            says("after", choice);
        }

        @Override
        public void checkDelete(T choice, Saving<DemoOrder> saving) {
            says("check delete", choice);
        }

        @Override
        public void afterDelete(T choice, Saving<DemoOrder> saving) {
            says("after delete", choice);
        }

        @Override
        public String view(T choice, DemoOrder order, String answer) {
            return answer + "+" + option.write(choice);
        }
    }
}
