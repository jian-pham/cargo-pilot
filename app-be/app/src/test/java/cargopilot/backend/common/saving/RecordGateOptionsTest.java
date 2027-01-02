package cargopilot.backend.common.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.rules.Comparison;
import cargopilot.backend.common.rules.Condition;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import cargopilot.backend.common.rules.RuleState;
import cargopilot.backend.common.saving.DemoOrderSteps.Chosen;
import cargopilot.backend.common.saving.DemoOrderSteps.Step;
import cargopilot.backend.common.saving.DemoOrderSteps.Way;
import cargopilot.backend.common.saving.port.AcceptedWarnings;
import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.step.SystemSaving;
import cargopilot.backend.common.saving.step.SystemStep;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.trial.domain.model.DemoOrder;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Conditions, kept choices, steps of the system, views and actions (ADR 0039), with steps of its own on a real table. */
class RecordGateOptionsTest extends RunningApplication {
    private static final AtomicInteger NEXT = new AtomicInteger();
    private static final LogicOption<Way> TAX = LogicOption.choice("test.tax", Way.SLOW);
    private static final LogicOption<Way> LIMIT = LogicOption.choice("test.limit", Way.SLOW).asOfToday();

    @Autowired
    RecordStore<DemoOrder, Long> orders;

    @Autowired
    AcceptedWarnings accepted;

    @Autowired
    RecordGate running;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    PlatformTransactionManager transactions;

    private final Chosen chosen = new Chosen();
    private final List<String> ran = new ArrayList<>();
    private final List<String> seen = new ArrayList<>();
    private final Step<Way> tax = new Step<>(TAX, ran);
    private final Step<Way> limit = new Step<>(LIMIT, ran);
    private List<Rule> rules = List.of();
    private Set<String> required = Set.of();
    private Map<String, String> sent = Map.of();
    private Consumer<SystemSaving> refusing = saving -> {};
    private DemoOrderSteps steps;
    private RecordGate gate;

    private final SystemStep watching = new SystemStep() {
        @Override
        public void check(SystemSaving saving) {
            seen.add("check " + saving.verb() + " " + (saving.id() == null ? "new" : "stored"));
            refusing.accept(saving);
        }

        @Override
        public void after(SystemSaving saving) {
            seen.add("after " + saving.verb() + " " + saving.name() + " " + saving.options() + " " + saving.user() + " " + saving.office());
            assertThat(saving.id()).isNotNull();
            assertThat(saving.at()).isNotNull();
        }
    };

    @BeforeEach
    void make() {
        steps = new DemoOrderSteps(orders);
        var settings = new CompanySettings() {
            @Override
            public int number(String screen, String name) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Set<String> requiredFields(String screen) {
                return required;
            }
        };
        var choices = new Choices() {
            @Override
            public Map<String, String> fieldsOf(String program) {
                return Map.of();
            }

            @Override
            public boolean offers(String list, String code) {
                throw new UnsupportedOperationException();
            }
        };
        gate = new RecordGate(program -> rules, settings, choices, accepted, () -> sent, chosen, List.of(watching));
    }

    private <T> T inTransaction(Supplier<T> work) {
        return TenantContext.call("acme", () -> new TransactionTemplate(transactions).execute(status -> work.get()));
    }

    private DemoOrder made() {
        return inTransaction(() -> gate.create(steps, "T-" + NEXT.incrementAndGet()));
    }

    private DemoOrder change(DemoOrder order, String note) {
        return inTransaction(() -> gate.update(steps, order.getId(), order.getVersion(), note));
    }

    private void delete(DemoOrder order) {
        inTransaction(() -> {
            gate.delete(steps, order.getId(), order.getVersion());
            return null;
        });
    }

    private String choicesOf(DemoOrder order) {
        return TenantContext.call("acme", () -> jdbc.sql("select choices::text from trial.demo_order where id = ?").param(order.getId()).query(String.class).single());
    }

    @Test
    void aConditionIsAskedOnceRightBeforeItsStepAndCountsUntilTheEnd() {
        steps.options.addAll(List.of(tax, limit));
        tax.before = (choice, saving) -> saving.record().setNote("filled in");
        limit.when = saving -> "filled in".equals(saving.record().getNote());
        var order = made();
        assertThat(ran).containsExactly("test.tax when", "test.tax before SLOW", "test.limit when", "test.limit before SLOW", "test.tax check SLOW", "test.limit check SLOW",
                "test.tax after SLOW", "test.limit after SLOW");
        ran.clear();
        tax.when = saving -> false;
        limit.when = saving -> true;
        order = change(order, "again");
        assertThat(ran).containsExactly("test.tax when", "test.limit when", "test.limit before SLOW", "test.limit check SLOW", "test.limit after SLOW");
        ran.clear();
        delete(order);
        assertThat(ran).containsExactly("test.tax when", "test.limit when", "test.limit check delete SLOW", "test.limit after delete SLOW");
    }

    private List<String> ranBefore() {
        return ran.stream().filter(one -> one.contains(" before ")).map(one -> one.substring(0, one.indexOf(' '))).toList();
    }

    /** The order of the code is only where nothing was set. */
    @Test
    void theOrderThatWasSetCountsForEverySaveAndForADeletion() {
        steps.options.addAll(List.of(tax, limit));
        made();
        assertThat(ranBefore()).containsExactly("test.tax", "test.limit");
        chosen.order = List.of("test.limit", "test.gone", "test.tax");
        ran.clear();
        var order = made();
        assertThat(ran).containsExactly("test.limit when", "test.limit before SLOW", "test.tax when", "test.tax before SLOW", "test.limit check SLOW", "test.tax check SLOW",
                "test.limit after SLOW", "test.tax after SLOW");
        assertThat(shown(order)).isEqualTo("one+SLOW+SLOW");
        ran.clear();
        delete(order);
        assertThat(ran).startsWith("test.limit when", "test.limit check delete SLOW", "test.tax when");
    }

    @Test
    void aNewRecordKeepsTheChoicesOfTodayAndOneOfTodayFollows() {
        steps.options.addAll(List.of(tax, limit));
        chosen.put("test.tax", "FAST");
        var order = made();
        assertThat(choicesOf(order)).isEqualTo("{\"test.tax\": \"FAST\"}");
        chosen.put("test.tax", "SLOW");
        chosen.put("test.limit", "FAST");
        ran.clear();
        change(order, "later");
        assertThat(ran).contains("test.tax before FAST", "test.limit before FAST");
    }

    @Test
    void aChoiceThatIsGivenWinsAndOneThatNobodyStepsForIsKeptToo() {
        steps.options.add(tax);
        steps.keeps.add(LogicOption.choice("test.action", Way.FAST));
        steps.keeps.add(LogicOption.number("test.number", "1.50", "0", "9"));
        steps.given = Map.of("test.tax", "FAST");
        // Nobody asks for it, because one is given.
        chosen.put("test.tax", "SOMEHOW");
        assertThat(choicesOf(made())).isEqualTo("{\"test.tax\": \"FAST\", \"test.action\": \"FAST\", \"test.number\": \"1.5\"}");
        assertThat(ran).contains("test.tax before FAST");
    }

    private Map<String, String> told(DemoOrder order) {
        return TenantContext.call("acme", () -> gate.choicesOf(steps, order));
    }

    /** An order from before the option follows the product, as its save does, and not the company. */
    @Test
    void theChoicesThatAreToldAreThoseOfTheSave() {
        var old = made();
        steps.options.addAll(List.of(tax, limit));
        steps.keeps.add(LogicOption.number("test.number", "1.50", "0", "9"));
        chosen.put("test.tax", "FAST");
        chosen.put("test.limit", "FAST");
        assertThat(told(old)).isEqualTo(Map.of("test.tax", "SLOW", "test.limit", "FAST", "test.number", "1.5"));
        assertThat(told(made())).isEqualTo(Map.of("test.tax", "FAST", "test.limit", "FAST", "test.number", "1.5"));
        steps.given = Map.of("test.tax", "FAST", "test.limit", "SLOW");
        assertThat(told(made())).containsEntry("test.limit", "SLOW");
    }

    @Test
    void aSaveIsRefusedWhenTheUserSawAnotherChoice() {
        steps.options.addAll(List.of(tax, limit));
        sent = Map.of("test.tax", "FAST", "test.limit", "SLOW", "test.screen", "ON");
        assertThatThrownBy(this::made).isInstanceOf(Problem.class).hasMessage("test.tax was FAST and is SLOW");
        assertThat(ran).isEmpty();
        sent = Map.of("test.tax", "SLOW", "test.limit", "SLOW", "test.screen", "ON");
        var order = made();

        // It keeps the one, and follows the company in the other.
        chosen.put("test.tax", "FAST");
        var changed = change(order, "one");
        chosen.put("test.limit", "FAST");
        assertThatThrownBy(() -> change(changed, "two")).isInstanceOf(Problem.class).hasMessage("test.limit was SLOW and is FAST");
        sent = Map.of("test.limit", "");
        assertThatThrownBy(() -> change(changed, "two")).isInstanceOf(Problem.class).hasMessageContaining("test.limit was  and is FAST");
        sent = Map.of();
        change(changed, "two");
    }

    /** For a record whose screen cannot open without the settings. Any other goes on as before: see the end of the test above. */
    @Test
    void aSaveIsRefusedWhenTheStepsAskForEveryChoiceAndOneIsNotNamed() {
        steps.options.addAll(List.of(tax, limit));
        steps.keeps.add(LogicOption.choice("test.action", Way.SLOW));
        var order = made();
        steps.needsSeenChoices = true;
        long before = inTransaction(orders::count);
        ran.clear();
        for (var some : List.of(Map.<String, String>of(), Map.of("test.tax", "SLOW", "test.limit", "SLOW"), Map.of("test.tax", "FAST"))) {
            sent = some;
            assertThatThrownBy(this::made).isInstanceOf(Problem.class).hasMessageContaining("test.action");
            assertThatThrownBy(() -> change(order, "one")).isInstanceOf(Problem.class).hasMessageContaining("test.action");
            assertThatThrownBy(() -> delete(order)).isInstanceOf(Problem.class).hasMessageContaining("test.action");
            // Logic that a caller adds does not take the question away.
            assertThatThrownBy(() -> inTransaction(() -> gate.with(steps).check(saving -> {}).create("T-" + NEXT.incrementAndGet()))).isInstanceOf(Problem.class);
        }
        assertThat(ran).isEmpty();
        assertThat(inTransaction(orders::count)).isEqualTo(before);
        assertThat(inTransaction(() -> steps.find(order.getId())).getNote()).isNull();

        sent = Map.of("test.tax", "SLOW", "test.limit", "SLOW", "test.action", "SLOW");
        made();
        delete(order);
    }

    /** The screen may warn by a choice, and only that one knows whether the user was warned. */
    @Test
    void aDeletionIsRefusedWhenTheUserSawAnotherChoice() {
        steps.options.add(limit);
        var order = made();
        sent = Map.of("test.limit", "SLOW");
        chosen.put("test.limit", "FAST");
        ran.clear();
        assertThatThrownBy(() -> delete(order)).isInstanceOf(Problem.class).hasMessage("test.limit was SLOW and is FAST");
        assertThat(ran).isEmpty();
        // A caller without such a screen is not asked, as for a save.
        sent = Map.of();
        delete(order);
    }

    /** What a step saves beside it is on no screen, and its record may have been made with other choices. */
    @Test
    void aSaveInsideAnotherOneIsNotAskedWhatTheUserSaw() {
        steps.options.add(tax);
        var inner = made();
        chosen.put("test.tax", "FAST");
        var outer = made();
        steps.after = saving -> {
            if (saving.record().getId().equals(outer.getId())) {
                gate.update(steps, inner.getId(), inner.getVersion(), "inside");
            }
        };
        sent = Map.of("test.tax", "FAST");
        steps.needsSeenChoices = true;
        change(outer, "outside");
        assertThat(ran).contains("test.tax after SLOW");
        assertThatThrownBy(() -> change(inner, "alone")).isInstanceOf(Problem.class);
    }

    private String shown(DemoOrder order) {
        Answers<DemoOrder, String> answers = any -> "one";
        return gate.view(steps, order, answers);
    }

    /** A record can be given one for an option of today too, to try it. Its steps and what is said of the save afterwards have the same. */
    @Test
    void aChoiceOfTodayThatIsTriedCountsForItsRecordAndIsNamedAfterwards() {
        steps.options.add(limit);
        steps.given = Map.of("test.limit", "FAST");
        var order = made();
        delete(change(order, "tried"));
        assertThat(ran).contains("test.limit check FAST", "test.limit check delete FAST").noneMatch(step -> step.endsWith("SLOW"));
        assertThat(seen).filteredOn(line -> line.startsWith("after")).hasSize(3).allMatch(line -> line.contains("name=test.limit, choice=FAST, ran=true"));
        assertThat(shown(order)).isEqualTo("one+FAST");
    }

    @Test
    void anUnknownChoiceStopsTheSaveAndAnOldRecordWithoutOneFollowsTheProduct() {
        var old = made();
        assertThat(choicesOf(old)).isEqualTo("{}");
        steps.options.add(tax);
        chosen.put("test.tax", "FAST");
        change(old, "old");
        assertThat(ran).contains("test.tax before SLOW");
        chosen.put("test.tax", "SOMEHOW");
        assertThatThrownBy(this::made).isInstanceOf(IllegalStateException.class).hasMessageContaining("SOMEHOW");
        chosen.clear();
        steps.given = Map.of("test.tax", "SOMEHOW");
        // Also where the step would not act.
        tax.when = saving -> false;
        assertThatThrownBy(this::made).isInstanceOf(IllegalStateException.class).hasMessageContaining("SOMEHOW");
    }

    @Test
    void theSystemSeesEverySaveAndCanRefuseIt() {
        steps.options.addAll(List.of(tax, new Step<>(LogicOption.number("test.number", "5", "0", "9"), ran)));
        tax.when = saving -> false;
        var order = change(made(), "seen");
        delete(order);
        String options = "[Option[name=test.tax, choice=SLOW, ran=false], Option[name=test.number, choice=null, ran=true]] system null";
        assertThat(seen).containsExactly("check create new", "after create test order " + options, "check update stored", "after update test order " + options,
                "check delete stored", "after delete test order " + options);
        refusing = saving -> saving.wrong("number", FieldError.INVALID);
        assertThatThrownBy(this::made).isInstanceOf(Problem.class).hasMessage("number invalid");
        refusing = saving -> saving.warn("number", FieldError.INVALID);
        assertThatThrownBy(this::made).isInstanceOf(Problem.class).hasMessage("1 warnings were not accepted");
    }

    @Test
    void theLogHasOneLineForEachSaveThatWasCommittedAndNoneOfTheCatalog() throws Exception {
        steps.options.add(tax);
        tax.when = saving -> false;
        steps.options.add(new Step<>(LogicOption.number("test.number", "5", "0", "9"), ran));
        var order = inTransaction(() -> running.create(steps, "T-" + NEXT.incrementAndGet()));
        assertThat(Files.readString(LOG)).contains("[acme//] ").containsOnlyOnce("create test order " + order.getId() + ": test.tax=SLOW skipped, test.number" + System.lineSeparator());
        TenantContext.call("acme", () -> new TransactionTemplate(transactions).execute(status -> {
            running.update(steps, order.getId(), 0, "lost");
            status.setRollbackOnly();
            return null;
        }));
        assertThat(Files.readString(LOG)).doesNotContain("update test order " + order.getId());

        var made = call("POST", "/api/system/customers", systemToken("sysadmin"), "{\"code\":\"SAVE-LOG\",\"name\":\"x\"}");
        assertThat(made.status()).isEqualTo(201);
        assertThat(Files.readString(LOG)).doesNotContain("create customer");
    }

    @Test
    void aViewChangesTheAnswerWithTheChoiceThatCountsWhereItsConditionIsTrue() {
        steps.options.addAll(List.of(tax, limit));
        chosen.put("test.tax", "FAST");
        var first = made();
        var second = made();
        chosen.put("test.tax", "SLOW");
        chosen.put("test.limit", "FAST");
        assertThat(shown(first)).isEqualTo("one+FAST+FAST");
        tax.when = saving -> saving.record() == second && !saving.added();
        var found = new PageImpl<>(List.of(first, second));
        Answers<DemoOrder, String> answers = order -> order == first ? "one" : "two";
        var page = PageResult.of(new PageQuery(null, null, null), found, gate.view(steps, found.getContent(), answers));
        assertThat(page.items()).containsExactly("one+FAST", "two+FAST+FAST");
        assertThat(page.total()).isEqualTo(2);
    }

    /** Sets the city to "done", and empties the note. */
    private class Finish implements RecordAction<DemoOrder> {
        final List<OptStep<DemoOrder, ?>> options = new ArrayList<>();
        Consumer<Saving<DemoOrder>> after = saving -> {};

        @Override
        public String name() {
            return "finish";
        }

        @Override
        public SaveSteps<?, ?, DemoOrder> steps() {
            return steps;
        }

        @Override
        public Object remember(DemoOrder order) {
            return order.getCity();
        }

        @Override
        public void change(Saving<DemoOrder> saving) {
            ran.add("change");
            saving.record().setCity("done");
            saving.record().setNote(null);
        }

        @Override
        public void check(Saving<DemoOrder> saving) {
            ran.add("check, was " + saving.stored(String.class));
            if (saving.stored(String.class).equals("done")) {
                saving.wrong("city", FieldError.INVALID);
            }
        }

        @Override
        public List<OptStep<DemoOrder, ?>> options() {
            return options;
        }

        @Override
        public void after(Saving<DemoOrder> saving) {
            ran.add("after");
            after.accept(saving);
        }
    }

    private DemoOrder finish(Finish finish, DemoOrder order, int version) {
        return inTransaction(() -> gate.run(finish, order.getId(), version));
    }

    @Test
    void anActionTakesTheSameWayWithStepsOfItsOwn() {
        steps.options.add(tax);
        var order = made();
        ran.clear();
        seen.clear();
        var finish = new Finish();
        finish.options.add(limit);
        assertThatThrownBy(() -> finish(finish, order, 7)).isInstanceOf(Problem.class).hasMessageContaining("version 7");
        assertThat(ran).isEmpty();
        var done = finish(finish, order, 0);
        assertThat(ran).containsExactly("change", "test.limit when", "test.limit before SLOW", "check, was Hanoi", "test.limit check SLOW", "after", "test.limit after SLOW");
        assertThat(seen.getLast()).startsWith("after finish test order [Option[name=test.limit");
        assertThat(done.getCity() + done.getVersion()).isEqualTo("done1");
        assertThatThrownBy(() -> finish(finish, done, 1)).isInstanceOf(Problem.class).hasMessage("city invalid");
        assertThatThrownBy(() -> TenantContext.call("acme", () -> gate.run(finish, order.getId(), 1))).hasMessageContaining("@Transactional");
    }

    @Test
    void anActionCannotChangeAfterwardsOrComeBackToItsRecord() {
        var order = made();
        var finish = new Finish();
        finish.after = saving -> saving.record().setNote("Unchecked");
        assertThatThrownBy(() -> finish(finish, order, 0)).hasMessageContaining("after it was checked");
        finish.after = saving -> gate.update(steps, order.getId(), 1, "back");
        assertThatThrownBy(() -> finish(finish, order, 0)).hasMessageContaining("is being saved already");
    }

    @Test
    void anActionIsRefusedWhenNewRecordsWouldNotKeepItsChoice() {
        var order = made();
        var finish = new Finish();
        finish.options.add(tax);
        assertThatThrownBy(() -> finish(finish, order, 0)).isInstanceOf(IllegalStateException.class).hasMessageContaining("does not keep test.tax, which finish needs");
        steps.keeps.add(TAX);
        assertThat(finish(finish, order, 0).getCity()).isEqualTo("done");
    }

    private static Rule rule(int id, RuleAction action, String field, String asked, Comparison comparison, String... values) {
        return new Rule(id, "x", RuleState.ON, null, List.of(new Condition(asked, comparison, List.of(values))), action, field, action == RuleAction.FILL ? "Filled" : null, "x", null);
    }

    @Test
    void whatIsSetForTheRecordCountsOnlyForWhatTheActionBringsAbout() {
        steps.fields = RecordFields.<DemoOrder>of("TEST", Object.class).text("city", DemoOrder::getCity).text("port", DemoOrder::getPort, DemoOrder::setPort).text("note", DemoOrder::getNote);
        var order = change(made(), "note");
        // Broken before the action too: the port that is required, and a rule about it.
        required = Set.of("port");
        rules = List.of(rule(1, RuleAction.REFUSE, "port", "port", Comparison.EMPTY), rule(2, RuleAction.FILL, "port", "port", Comparison.EMPTY));
        var done = finish(new Finish(), order, 1);
        assertThat(done.getPort()).isNull();

        rules = List.of();
        required = Set.of();
        var other = change(made(), "note");
        required = Set.of("note");
        assertThatThrownBy(() -> finish(new Finish(), other, other.getVersion())).isInstanceOf(Problem.class).hasMessage("note NotNull");
        required = Set.of();
        rules = List.of(rule(3, RuleAction.REFUSE, "city", "city", Comparison.IS, "done"));
        assertThatThrownBy(() -> finish(new Finish(), other, other.getVersion())).isInstanceOf(Problem.class).hasMessage("city rule:3");
        rules = List.of(rule(4, RuleAction.WARN, "city", "city", Comparison.CHANGED));
        assertThatThrownBy(() -> finish(new Finish(), other, other.getVersion())).isInstanceOf(Problem.class).hasMessage("1 warnings were not accepted");
    }

    @Test
    void aRecordThatComesBackIsRefusedAndTheChainIsNamed() {
        var order = made();
        steps.after = saving -> gate.update(steps, order.getId(), saving.record().getVersion(), "back");
        String name = "test order " + order.getId();
        assertThatThrownBy(() -> change(order, "one")).isInstanceOf(IllegalStateException.class).hasMessage(name + " is being saved already: " + name + " -> " + name);
        // A new record has its id by the time its after runs.
        steps.after = saving -> gate.delete(steps, saving.record().getId(), 0);
        assertThatThrownBy(this::made).isInstanceOf(IllegalStateException.class).hasMessageContaining("is being saved already: test order ");
        // Another one is no circle, and nothing is left of the saves that failed.
        var other = new DemoOrderSteps(orders);
        steps.after = saving -> gate.update(other, order.getId(), 0, "from another");
        made();
        steps.after = saving -> {};
        assertThat(inTransaction(() -> gate.update(steps, order.getId(), 1, "one")).getVersion()).isEqualTo(2);
    }

    @Test
    void aChainThatAlwaysMakesNewRecordsEnds() {
        var depth = new AtomicInteger();
        steps.after = saving -> {
            depth.incrementAndGet();
            gate.create(steps, "T-" + NEXT.incrementAndGet());
        };
        for (int i = 0; i < 2; i++) {
            depth.set(0);
            assertThatThrownBy(this::made).isInstanceOf(IllegalStateException.class).hasMessageStartingWith("more than 5 saves inside each other: test order ")
                    .hasMessageEndingWith("-> new test order");
            assertThat(depth).hasValue(5);
        }
        depth.set(0);
        steps.after = saving -> {
            if (depth.incrementAndGet() < 5) {
                gate.create(steps, "T-" + NEXT.incrementAndGet());
            }
        };
        made();
        assertThat(depth).hasValue(5);
    }

    @Test
    void oneRecordAfterAnotherInOneTransactionIsNoChain() {
        var last = inTransaction(() -> {
            DemoOrder order = null;
            for (int i = 0; i < 7; i++) {
                order = gate.create(steps, "T-" + NEXT.incrementAndGet());
            }
            gate.update(steps, order.getId(), 0, "one");
            return gate.update(steps, order.getId(), 1, "two");
        });
        assertThat(last.getVersion()).isEqualTo(2);
    }

    /** ADR 0042: the options still run, after it, and the order of the company and the kept choices count as without it. */
    @Test
    void whatACallerAddsRunsBeforeTheOptions() {
        steps.options.addAll(List.of(tax, limit));
        chosen.order = List.of("test.limit", "test.tax");
        var call = gate.with(steps).before(saving -> ran.add("added before")).check(saving -> ran.add("added check")).after(saving -> ran.add("added after"));
        String answer = inTransaction(() -> call.create("T-" + NEXT.incrementAndGet(), order -> order.getChoices().toString()));
        assertThat(ran).startsWith("added before", "test.limit when", "test.limit before SLOW", "test.tax when", "test.tax before SLOW", "added check", "test.limit check SLOW", "test.tax check SLOW",
                "added after", "test.limit after SLOW", "test.tax after SLOW");
        assertThat(answer).isEqualTo("{test.tax=SLOW}+SLOW+SLOW");
        assertThat(seen).first().isEqualTo("check create new");
    }

    @Test
    void aCallerAddsLogicToAnAction() {
        var order = made();
        seen.clear();
        var action = RecordAction.of("finish", steps, saving -> {
            ran.add("change");
            saving.record().setNote("done");
        }, limit);
        ran.clear();
        var call = gate.with(action).before(saving -> ran.add("added before, " + saving.record().getNote())).check(saving -> ran.add("added check")).after(saving -> ran.add("added after"));
        assertThat(inTransaction(() -> call.run(order.getId(), 0)).getNote()).isEqualTo("done");
        assertThat(ran).containsExactly("change", "added before, done", "test.limit when", "test.limit before SLOW", "added check", "test.limit check SLOW", "added after", "test.limit after SLOW");
        assertThat(seen).last().asString().startsWith("after finish test order");
        var refusing = call.check(saving -> saving.wrong("note", "invalid"));
        assertThatThrownBy(() -> inTransaction(() -> refusing.run(order.getId(), 1))).hasMessage("note invalid");
    }
}
