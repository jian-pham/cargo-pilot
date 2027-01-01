package cargopilot.backend.common.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.rules.Comparison;
import cargopilot.backend.common.rules.Condition;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import cargopilot.backend.common.rules.RuleState;
import cargopilot.backend.common.saving.port.AcceptedWarnings;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.step.SystemSaving;
import cargopilot.backend.common.saving.step.SystemStep;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.StoredRow;
import cargopilot.backend.common.saving.table.TableChanges;
import cargopilot.backend.common.saving.table.TableSteps;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.master.application.port.out.TradePartnerStore;
import cargopilot.backend.master.domain.model.TradePartner;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** The frame for a whole table (ADR 0035, and 0030), with steps of its own on a real table. */
class SaveTableTest extends RunningApplication {
    @Autowired
    CompanyLogic logic;

    @Autowired
    RecordGate gate;

    @Autowired
    AcceptedWarnings accepted;

    @Autowired
    TradePartnerStore partners;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    PlatformTransactionManager transactions;

    private record Row(Long id, String name, int version) implements StoredRow {}

    /** An added row is its code, which is its name too. A name of only "?" cannot be made. */
    private class Steps implements TableSteps<String, Row, TradePartner> {
        final List<String> ran = new ArrayList<>();
        Consumer<Saving<TradePartner>> after = saving -> {};
        RecordFields<TradePartner> fields = RecordFields.none();
        List<OptStep<TradePartner, ?>> options = List.of();

        @Override
        public List<OptStep<TradePartner, ?>> options() {
            return options;
        }

        @Override
        public String name() {
            return "test partner";
        }

        @Override
        public TradePartnerStore repository() {
            return partners;
        }

        @Override
        public RecordFields<TradePartner> fields() {
            return fields;
        }

        @Override
        public Object remember(TradePartner partner) {
            return partner.getName();
        }

        @Override
        public TradePartner create(String body) {
            ran.add("create " + body);
            var partner = new TradePartner();
            partner.setCode(body);
            partner.setName(made(body));
            return partner;
        }

        @Override
        public void change(TradePartner partner, Row body) {
            ran.add("change " + partner.getCode());
            partner.setName(made(body.name()));
        }

        private String made(String name) {
            if (name.equals("?")) {
                throw Problem.field("name", FieldError.INVALID);
            }
            return name;
        }

        @Override
        public void check(Saving<TradePartner> saving) {
            ran.add("check " + saving.record().getCode());
            if (saving.record().getName().equals("wrong")) {
                saving.wrong("name", FieldError.INVALID);
                saving.wrong("taxId", FieldError.MISSING);
            } else if (saving.record().getName().equals("thrown")) {
                throw Problem.of(CommonError.LAST_ADMINISTRATOR, "without a field");
            }
        }

        @Override
        public void checkDelete(Saving<TradePartner> saving) {
            ran.add("check delete " + saving.record().getCode());
            if (saving.record().getName().equals("kept")) {
                saving.wrong("code", "choiceInUse");
            }
        }

        @Override
        public void checkTable(SavingTable<String, Row, TradePartner> table) {
            ran.add("check table");
            table.requireFree("code", code -> code, List.of("TAKEN"));
        }

        @Override
        public void writeLines(Saving<TradePartner> saving) {
            ran.add("lines " + saving.record().getCode());
        }

        @Override
        public void after(Saving<TradePartner> saving) {
            ran.add("after " + saving.record().getCode() + ", was " + saving.stored(String.class));
            after.accept(saving);
        }

        @Override
        public void afterDelete(Saving<TradePartner> saving) {
            ran.add("after delete " + saving.record().getCode());
        }
    }

    private <T> T inTransaction(Supplier<T> work) {
        return TenantContext.call("acme", () -> new TransactionTemplate(transactions).execute(status -> work.get()));
    }

    private Row stored(String code, String name) {
        long id = inTransaction(() -> gate.create(new Steps(), code)).getId();
        TenantContext.call("acme", () -> jdbc.sql("update master.trade_partner set name = ? where id = ?").params(name, id).update());
        return new Row(id, name, 0);
    }

    private List<String> kept(String start) {
        return TenantContext.call("acme", () -> jdbc.sql("select code || ' ' || name from master.trade_partner where code like ? order by code").param(start + "%")
                .query(String.class).list());
    }

    private void refused(Steps steps, TableChanges<String, Row> sent, String message) {
        assertThatThrownBy(() -> inTransaction(() -> gate.saveTable(steps, sent))).isInstanceOf(Problem.class).hasMessage(message);
        assertThat(steps.ran).noneMatch(step -> step.startsWith("lines") || step.startsWith("after"));
    }

    private static Row to(Row row, String name) {
        return new Row(row.id(), name, row.version());
    }

    @Test
    void everyRowIsCheckedBeforeTheFirstIsWritten() {
        var changed = stored("TBL-A1", "One");
        var deleted = stored("TBL-A2", "Two");
        var steps = new Steps();
        var saved = inTransaction(() -> gate.saveTable(steps, new TableChanges<>(List.of("TBL-A3", "TBL-A4"), List.of(to(changed, "Other")), List.of(deleted))));
        assertThat(steps.ran).containsExactly("create TBL-A3", "create TBL-A4", "change TBL-A1", "check TBL-A3", "check TBL-A4", "check TBL-A1", "check delete TBL-A2",
                "check table", "lines TBL-A3", "lines TBL-A4", "lines TBL-A1", "after TBL-A3, was null", "after TBL-A4, was null", "after TBL-A1, was One",
                "after delete TBL-A2");
        assertThat(saved).extracting(one -> one.getCode() + " " + one.getVersion()).containsExactly("TBL-A3 0", "TBL-A4 0", "TBL-A1 1");
        assertThat(kept("TBL-A")).containsExactly("TBL-A1 Other", "TBL-A3 TBL-A3", "TBL-A4 TBL-A4");
    }

    @Test
    void oneAnswerNamesEveryRowThatIsWrongAndNothingIsSaved() {
        var one = stored("TBL-B1", "One");
        var two = stored("TBL-B2", "Two");
        var three = stored("TBL-B3", "kept");
        var none = new Row(0L, "x", 0);
        // Also a row that could not be made, one that is there twice, and a refusal that names no field.
        refused(new Steps(), new TableChanges<>(List.of("TBL-B4", "?", "TBL-B4", "TAKEN"),
                List.of(to(one, "wrong"), none, to(one, "again"), to(two, "thrown")), List.of(three, none, two)),
                "added[1].name invalid, added[2].code inUse, added[3].code inUse, changed[0].name invalid, changed[0].taxId NotNull, changed[1].id invalid, "
                        + "changed[2].id invalid, changed[3].code lastAdministrator, deleted[0].code choiceInUse, deleted[1].code invalid, deleted[2].code invalid");
        assertThat(kept("TBL-B")).containsExactly("TBL-B1 One", "TBL-B2 Two", "TBL-B3 kept");
    }

    private enum Choice { USUAL }

    @Test
    void anOptionHasItsSayAboutADeletedRow() {
        var row = stored("TBL-F1", "One");
        var steps = new Steps();
        var asking = new OptStep<TradePartner, Choice>() {
            boolean refuses = true;

            @Override
            public LogicOption<Choice> option() {
                return LogicOption.choice("test.delete", Choice.USUAL);
            }

            @Override
            public void checkDelete(Choice choice, Saving<TradePartner> saving) {
                if (refuses) {
                    saving.wrong("name", FieldError.INVALID);
                } else {
                    saving.warn("name", FieldError.INVALID);
                }
            }
        };
        steps.options = List.of(asking);
        var sent = new TableChanges<String, Row>(List.of(), List.of(), List.of(row));
        refused(steps, sent, "deleted[0].name invalid");
        asking.refuses = false;
        refused(steps, sent, "1 warnings were not accepted");
        assertThat(kept("TBL-F")).containsExactly("TBL-F1 One");
    }

    /** A row that comes back is refused too, whatever its place in the table. */
    @Test
    void theSystemSeesEveryRowAndNoRowComesBack() {
        var changed = stored("TBL-G1", "One");
        var deleted = stored("TBL-G2", "Two");
        var seen = new ArrayList<String>();
        var watching = new SystemStep() {
            @Override
            public void after(SystemSaving saving) {
                seen.add(saving.verb() + " " + saving.name() + " " + (saving.id() != null));
            }
        };
        var watched = with(List.of(), "name", watching);
        var steps = new Steps();
        inTransaction(() -> watched.saveTable(steps, new TableChanges<>(List.of("TBL-G3"), List.of(to(changed, "Other")), List.of(deleted))));
        assertThat(seen).containsExactly("create test partner true", "update test partner true", "delete test partner true");
        steps.after = saving -> gate.update(new Steps(), changed.id(), 1, to(changed, "back"));
        assertThatThrownBy(() -> inTransaction(() -> gate.saveTable(steps, new TableChanges<>(List.of("TBL-G4"), List.of(new Row(changed.id(), "Again", 1))))))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("test partner %d is being saved already: 2 rows of test partner -> test partner %d".formatted(changed.id(), changed.id()));
        assertThat(kept("TBL-G")).containsExactly("TBL-G1 Other", "TBL-G3 TBL-G3");
    }

    @Test
    void oldVersionsAreSaidTogetherAndAfterWhatIsWrong() {
        var one = stored("TBL-C1", "One");
        var two = stored("TBL-C2", "Two");
        var late = new Row(one.id(), "Late", 7);
        var gone = new Row(two.id(), "x", 7);
        assertThatThrownBy(() -> inTransaction(() -> gate.saveTable(new Steps(), new TableChanges<>(List.of("TBL-C3"), List.of(late), List.of(gone)))))
                .isInstanceOf(Problem.class).hasMessage("2 of the records were changed by someone else");
        refused(new Steps(), new TableChanges<>(List.of("TAKEN"), List.of(late), List.of(gone)), "added[0].code inUse");
        assertThat(kept("TBL-C")).containsExactly("TBL-C1 One", "TBL-C2 Two");
    }

    @Test
    void noRowIsChangedAfterItWasChecked() {
        var first = stored("TBL-D1", "One");
        var steps = new Steps();
        // Not even by the step of another row.
        steps.after = saving -> partners.findById(first.id()).orElseThrow().setName("Unchecked");
        assertThatThrownBy(() -> inTransaction(() -> gate.saveTable(steps, new TableChanges<>(List.of("TBL-D2"), List.of(to(first, "Fine"))))))
                .hasMessageContaining("after it was checked");
        assertThat(kept("TBL-D")).containsExactly("TBL-D1 One");
    }

    @Test
    void anEmptyTableSavesNothing() {
        assertThat(inTransaction(() -> gate.saveTable(new Steps(), new TableChanges<>(List.of(), List.of())))).isEmpty();
    }

    /** No table has fields for rules yet. */
    @Test
    void rulesAndWhatTheCompanyRequiresCountForEveryRow() {
        var steps = new Steps();
        steps.fields = RecordFields.<TradePartner>of("TEST", Row.class).text("name", TradePartner::getName).text("taxId", TradePartner::getTaxId)
                .text("address", TradePartner::getAddress, TradePartner::setAddress);
        var refusing = rule(1, RuleAction.REFUSE, "name", null, "TBL-E1");
        var filling = rule(2, RuleAction.FILL, "address", "Toronto", "TBL-E2");
        var warning = rule(3, RuleAction.WARN, "name", null, "TBL-E2");
        var sent = new TableChanges<String, Row>(List.of("TBL-E1", "TBL-E2"), List.of());
        assertThatThrownBy(() -> inTransaction(() -> with(List.of(refusing, warning), "taxId").saveTable(steps, sent)))
                .hasMessage("added[0].taxId NotNull, added[0].name rule:1, added[1].taxId NotNull");
        assertThatThrownBy(() -> inTransaction(() -> with(List.of(filling, warning), "address").saveTable(steps, sent))).hasMessage("added[0].address NotNull");
        assertThatThrownBy(() -> inTransaction(() -> with(List.of(warning), "name").saveTable(steps, sent))).hasMessage("1 warnings were not accepted");

        var call = new MockHttpServletRequest();
        call.addHeader("Accepted-Warnings", "3");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(call));
        try {
            var saved = inTransaction(() -> with(List.of(filling, warning), "name").saveTable(steps, sent));
            assertThat(saved).extracting(TradePartner::getAddress).containsExactly(null, "Toronto");
        } finally {
            RequestContextHolder.resetRequestAttributes();
        }
    }

    private static Rule rule(int id, RuleAction action, String field, String value, String name) {
        return new Rule(id, "x", RuleState.ON, null, List.of(new Condition("name", Comparison.IS, List.of(name))), action, field, value, "x", null);
    }

    private RecordGate with(List<Rule> rules, String required, SystemStep... system) {
        var settings = new CompanySettings() {
            @Override
            public int number(String screen, String name) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Set<String> requiredFields(String screen) {
                return Set.of(required);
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
        return new RecordGate(program -> rules, settings, choices, accepted, Map::of, logic, List.of(system));
    }

    /** ADR 0042. */
    @Test
    void whatACallerAddsRunsForEachRow() {
        var changed = stored("TBL-W1", "One");
        var deleted = stored("TBL-W2", "Two");
        var steps = new Steps();
        var call = gate.with(steps).before(saving -> saving.record().setName(saving.record().getName() + "!")).check(saving -> steps.ran.add("added check " + saving.record().getCode()))
                .after(saving -> steps.ran.add("added after " + saving.record().getCode())).afterDelete(saving -> steps.ran.add("added after delete " + saving.record().getCode()));
        var sent = new TableChanges<>(List.of("TBL-W3"), List.of(to(changed, "Other")), List.of(deleted));
        var refusing = call.check(saving -> saving.wrong("name", FieldError.INVALID));
        assertThatThrownBy(() -> inTransaction(() -> refusing.saveTable(sent))).hasMessage("added[0].name invalid, changed[0].name invalid");
        steps.ran.clear();
        inTransaction(() -> call.saveTable(sent));
        assertThat(steps.ran).containsExactly("create TBL-W3", "change TBL-W1", "check TBL-W3", "added check TBL-W3", "check TBL-W1", "added check TBL-W1", "check delete TBL-W2", "check table",
                "lines TBL-W3", "lines TBL-W1", "after TBL-W3, was null", "added after TBL-W3", "after TBL-W1, was One", "added after TBL-W1", "after delete TBL-W2", "added after delete TBL-W2");
        assertThat(kept("TBL-W")).containsExactly("TBL-W1 Other!", "TBL-W3 TBL-W3!");
    }
}
