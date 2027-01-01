package cargopilot.backend.common.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.saving.lines.RecordLines;
import cargopilot.backend.common.saving.lines.SentLine;
import cargopilot.backend.common.saving.lines.StoredLines;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.platform.CompanyTest;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoOrderLine;
import jakarta.persistence.EntityManagerFactory;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;
import java.util.stream.IntStream;
import org.hibernate.SessionFactory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Lines in a table of their own (ADR 0043), with the running gate, on the orders of the demo. Each criterion is one of the ADR. */
class LinesOfARecordTest extends CompanyTest {
    private static final AtomicInteger NEXT = new AtomicInteger();

    record Sent(Long id, String description, String amount) implements SentLine {}

    record Values(String description, BigDecimal amount) {}

    @Autowired
    RecordGate gate;

    @Autowired
    RecordStore<DemoOrder, Long> orders;

    @Autowired
    History history;

    @Autowired
    PlatformTransactionManager transactions;

    private final List<String> told = new ArrayList<>();

    private <T> T saving(Supplier<T> work) {
        return TenantContext.call("acme", () -> new TransactionTemplate(transactions).execute(status -> work.get()));
    }

    /** The body is the lines. What became of them is told in the check and after the save. */
    private final class Steps implements SaveSteps<List<Sent>, List<Sent>, DemoOrder> {
        @Override
        public String name() {
            return "order with lines";
        }

        @Override
        public RecordStore<DemoOrder, Long> repository() {
            return orders;
        }

        @Override
        public Object remember(DemoOrder order) {
            return StoredLines.of(order.getLines(), line -> new Values(line.getDescription(), line.getAmount()));
        }

        @Override
        public DemoOrder create(List<Sent> body) {
            var order = new DemoOrder(Map.of());
            order.setNumber("L-" + NEXT.incrementAndGet());
            order.setCustomer("Delta");
            order.setCurrency("CAD");
            order.setRate(BigDecimal.ONE);
            change(order, body);
            return order;
        }

        @Override
        public void change(DemoOrder order, List<Sent> body) {
            RecordLines.merge("lines", order, order.getLines(), body, DemoOrderLine::new, (line, sent) -> {
                line.setDescription(sent.description());
                line.setAmount(new BigDecimal(sent.amount()));
                line.setVatPercent(BigDecimal.ZERO);
            });
            order.addUp(BigDecimal.ZERO, BigDecimal.ZERO, "CAD");
        }

        @Override
        public void check(Saving<DemoOrder> saving) {
            tell("check", saving);
        }

        @Override
        public void after(Saving<DemoOrder> saving) {
            tell("after", saving);
        }

        @SuppressWarnings("unchecked")
        private void tell(String when, Saving<DemoOrder> saving) {
            if (!saving.added()) {
                var lines = ((StoredLines<DemoOrderLine, Values>) saving.stored(StoredLines.class)).compare(saving.record().getLines());
                told.add(when + " added " + lines.added().stream().map(line -> line.getDescription() + (line.getId() == null ? " without id" : " with id")).toList()
                        + " changed " + lines.changed().stream().map(line -> "lines[" + line.line().getPlace() + "] was " + line.before().description() + " " + line.before().amount().stripTrailingZeros().toPlainString()).toList()
                        + " removed " + lines.removed().stream().map(line -> line.before().description()).toList());
            }
        }
    }

    private final Steps steps = new Steps();

    private DemoOrder make(Sent... lines) {
        return saving(() -> gate.create(steps, List.of(lines)));
    }

    private DemoOrder change(DemoOrder order, int version, Sent... lines) {
        told.clear();
        return saving(() -> gate.update(steps, order.getId(), version, List.of(lines)));
    }

    private static Sent kept(DemoOrder order, int line) {
        return changed(order, line, order.getLines().get(line).getAmount().toPlainString());
    }

    private static Sent changed(DemoOrder order, int line, String amount) {
        var stored = order.getLines().get(line);
        return new Sent(stored.getId(), stored.getDescription(), amount);
    }

    private String stored(DemoOrder order) {
        return saving(() -> {
            var found = orders.findById(order.getId()).orElseThrow();
            return found.getVersion() + " " + found.getLines().stream().map(line -> line.getId() + ":" + line.getDescription() + ":" + line.getAmount().stripTrailingZeros().toPlainString()).toList();
        });
    }

    private DemoOrder three() {
        return make(new Sent(null, "A", "1"), new Sent(null, "B", "2"), new Sent(null, "C", "3"));
    }

    /** Criteria 1 and 4. */
    @Test
    void oneSaveAddsChangesAndRemovesLinesAndTheOthersStayWhatTheyAre() {
        var order = three();
        long b = order.getLines().get(1).getId();
        long c = order.getLines().get(2).getId();
        var saved = change(order, 0, new Sent(null, "New", "9"), changed(order, 2, "30"), kept(order, 1));
        long made = saved.getLines().getFirst().getId();
        assertThat(stored(order)).isEqualTo("1 [" + made + ":New:9, " + c + ":C:30, " + b + ":B:2]");
        // The line that only stands elsewhere is no change. The new one gets its id when it is written.
        assertThat(told.getFirst()).startsWith("check added [New").endsWith(" changed [lines[1] was C 3] removed [A]");
        assertThat(told.getLast()).isEqualTo("after added [New with id] changed [lines[1] was C 3] removed [A]");
    }

    /** Criterion 1: the lines below move up, and only the one that is gone is told. Criterion 4: 2.00 is 2. */
    @Test
    void removingTheFirstLineIsOneChange() {
        var order = three();
        change(order, 0, changed(order, 1, "2.00"), kept(order, 2));
        assertThat(told).containsExactly("check added [] changed [] removed [A]", "after added [] changed [] removed [A]");
    }

    /** Criterion 2. */
    @Test
    void twoUsersWhoEachChangeALineDoNotOverwriteEachOther() {
        var order = three();
        assertThat(change(order, 0, changed(order, 0, "10"), kept(order, 1), kept(order, 2)).getVersion()).isEqualTo(1);
        assertThatThrownBy(() -> change(order, 0, kept(order, 0), changed(order, 1, "20"), kept(order, 2))).isInstanceOf(Problem.class).hasMessageContaining("version 0 was sent, the record is at 1");
        assertThat(stored(order)).startsWith("1 [").contains(":A:10", ":B:2,");
        // Also when nothing was changed: an option may have changed a line, and nobody has to look for it.
        assertThat(change(order, 1, changed(order, 0, "10"), kept(order, 1), kept(order, 2)).getVersion()).isEqualTo(2);
        assertThat(historyOf(order)).as("four new rows, then a line and the sums of the order, and nothing for the last save").hasSize(6);
    }

    @Test
    void anActionThatChangesALineSaysSo() {
        var order = three();
        RecordAction<DemoOrder> raise = RecordAction.of("raise", steps, saving -> {
            saving.record().getLines().getFirst().setAmount(new BigDecimal("100"));
            saving.record().touch();
        });
        assertThat(saving(() -> gate.run(raise, order.getId(), 0)).getVersion()).isEqualTo(1);
        assertThat(stored(order)).startsWith("1 [").contains(":A:100,");
    }

    /** Criterion 3. */
    @Test
    void anIdOfAnotherOrderOrSentTwiceIsRefusedAtTheLine() {
        var order = three();
        var other = three();
        for (var wrong : Map.of("lines[1].id", kept(other, 1), "lines[2].id", kept(order, 0)).entrySet()) {
            var lines = new ArrayList<>(List.of(kept(order, 0), kept(order, 1), kept(order, 2)));
            lines.set(wrong.getKey().charAt(6) - '0', wrong.getValue());
            assertThatThrownBy(() -> change(order, 0, lines.toArray(Sent[]::new))).isInstanceOfSatisfying(Problem.class,
                    problem -> assertThat(problem.fields()).extracting(field -> field.name() + " " + field.code()).containsExactly(wrong.getKey() + " invalid"));
        }
        assertThatThrownBy(() -> make(kept(order, 0))).isInstanceOf(Problem.class);
        assertThat(stored(order)).startsWith("0 [");
    }

    private List<String> historyOf(DemoOrder order) {
        return TenantContext.call("acme", () -> history.changesOf(DemoOrder.class, order.getId(), new PageQuery(null, null, null)).items().stream().map(LinesOfARecordTest::told).toList());
    }

    private static String told(ChangeResponse change) {
        return change.entity() + " " + change.action() + " " + change.changes().stream().map(field -> field.field() + " " + field.before() + " -> " + field.after()).toList();
    }

    /** Criterion 5: newest first. */
    @Test
    void theHistoryOfAnOrderHasItsLinesAlsoWhenTheyAreGone() {
        var order = make(new Sent(null, "A", "1"), new Sent(null, "B", "2"));
        assertThat(historyOf(order)).containsExactlyInAnyOrder("DemoOrder CREATE []", "DemoOrderLine CREATE []", "DemoOrderLine CREATE []");
        change(order, 0, changed(order, 1, "3"));
        assertThat(historyOf(order).subList(0, 3)).anySatisfy(line -> assertThat(line).startsWith("DemoOrderLine UPDATE [amount 2").endsWith(" -> 3]"))
                .anySatisfy(line -> assertThat(line).startsWith("DemoOrderLine DELETE").contains("description \"A\" -> null").doesNotContain("order", "place"));
        saving(() -> {
            gate.delete(steps, order.getId(), 1);
            return null;
        });
        assertThat(historyOf(order)).hasSize(7).filteredOn(line -> line.contains(" DELETE ")).hasSize(3);
        assertThat(historyOf(three())).as("nothing of another order").hasSize(4);
    }

    /** Criterion 7. */
    @Test
    void theLinesOfManyOrdersAreReadAtOnce(@Autowired @Qualifier("entityManagerFactory") EntityManagerFactory companies) {
        var ids = saving(() -> IntStream.range(0, 200).mapToObj(i -> gate.create(steps, List.of(new Sent(null, "A", "1"))).getId()).toList());
        var statistics = companies.unwrap(SessionFactory.class).getStatistics();
        boolean was = statistics.isStatisticsEnabled();
        statistics.setStatisticsEnabled(true);
        try {
            long read = saving(() -> {
                var found = orders.findAllById(ids);
                statistics.clear();
                assertThat(found.stream().mapToInt(order -> order.getLines().size()).sum()).isEqualTo(200);
                return statistics.getPrepareStatementCount();
            });
            assertThat(read).isEqualTo(1);
        } finally {
            statistics.setStatisticsEnabled(was);
        }
    }
}
