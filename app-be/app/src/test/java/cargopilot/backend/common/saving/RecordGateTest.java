package cargopilot.backend.common.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.master.application.port.out.TradePartnerStore;
import cargopilot.backend.master.domain.model.TradePartner;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** The frame of every save (ADR 0035), with steps of its own on a real table. */
class RecordGateTest extends RunningApplication {
    @Autowired
    RecordGate gate;

    @Autowired
    TradePartnerStore partners;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    PlatformTransactionManager transactions;

    /** The body is the name; a new record gets it as its code too. */
    /** Says what it did, with the choice of the company. */
    private static class Option implements OptStep<TradePartner, Choice> {
        final List<String> ran = new ArrayList<>();
        Consumer<Saving<TradePartner>> check = saving -> {};

        @Override
        public LogicOption<Choice> option() {
            return LogicOption.choice("test.delete", Choice.USUAL);
        }

        @Override
        public void checkDelete(Choice choice, Saving<TradePartner> saving) {
            ran.add("option check delete " + choice);
            check.accept(saving);
        }

        @Override
        public void afterDelete(Choice choice, Saving<TradePartner> saving) {
            ran.add("option after delete " + choice);
        }
    }

    private enum Choice { USUAL }

    private class Steps implements SaveSteps<String, String, TradePartner> {
        final List<String> ran = new ArrayList<>();
        Consumer<Saving<TradePartner>> check = saving -> {};
        Consumer<Saving<TradePartner>> after = saving -> {};
        final Option option = new Option();

        @Override
        public String name() {
            return "test partner";
        }

        @Override
        public RecordStore<TradePartner, Long> repository() {
            return partners;
        }

        @Override
        public TradePartner create(String body) {
            ran.add("create");
            var partner = new TradePartner();
            partner.setCode(body);
            partner.setName(body);
            return partner;
        }

        @Override
        public void change(TradePartner partner, String body) {
            ran.add("change");
            partner.setName(body);
        }

        @Override
        public void calculate(Saving<TradePartner> saving) {
            ran.add("calculate");
        }

        @Override
        public void check(Saving<TradePartner> saving) {
            ran.add("check " + (saving.added() ? "new" : "stored"));
            check.accept(saving);
        }

        @Override
        public void writeLines(Saving<TradePartner> saving) {
            ran.add("lines, id " + (saving.record().getId() != null));
        }

        @Override
        public void after(Saving<TradePartner> saving) {
            ran.add("after");
            after.accept(saving);
        }

        @Override
        public List<OptStep<TradePartner, ?>> options() {
            return List.of(option);
        }

        @Override
        public void checkDelete(Saving<TradePartner> saving) {
            option.ran.add("check delete");
        }

        @Override
        public void afterDelete(Saving<TradePartner> saving) {
            option.ran.add("after delete, left " + names(saving.record().getCode()).size());
            after.accept(saving);
        }
    }

    private void delete(Steps steps, TradePartner partner, int version) {
        inTransaction(() -> {
            gate.delete(steps, partner.getId(), version);
            return null;
        });
    }

    private <T> T inTransaction(Supplier<T> work) {
        return TenantContext.call("acme", () -> new TransactionTemplate(transactions).execute(status -> work.get()));
    }

    private List<String> names(String code) {
        return TenantContext.call("acme", () -> jdbc.sql("select name from master.trade_partner where code = ?").param(code).query(String.class).list());
    }

    @Test
    void theStepsRunInTheirOrder() {
        var steps = new Steps();
        var made = inTransaction(() -> gate.create(steps, "SAVE-ORDER"));
        assertThat(steps.ran).containsExactly("create", "calculate", "check new", "lines, id true", "after");
        steps.ran.clear();
        var changed = inTransaction(() -> gate.update(steps, made.getId(), 0, "Renamed"));
        assertThat(steps.ran).containsExactly("change", "calculate", "check stored", "lines, id true", "after");
        assertThat(changed.getVersion()).isEqualTo(1);
        assertThat(names("SAVE-ORDER")).containsExactly("Renamed");
    }

    @Test
    void aCheckNamesEverythingThatIsWrongAndNothingIsSaved() {
        var steps = new Steps();
        var made = inTransaction(() -> gate.create(steps, "SAVE-CHECK"));
        steps.ran.clear();
        steps.check = saving -> {
            saving.wrong("name", FieldError.INVALID);
            saving.wrong("taxId", FieldError.MISSING);
        };
        assertThatThrownBy(() -> inTransaction(() -> gate.update(steps, made.getId(), 0, "Wrong"))).isInstanceOf(Problem.class)
                .hasMessageContaining("name invalid").hasMessageContaining("taxId NotNull");
        assertThat(steps.ran).containsExactly("change", "calculate", "check stored");
        assertThat(names("SAVE-CHECK")).containsExactly("SAVE-CHECK");
    }

    /** Without a request nobody can accept anything, so a job that saves is refused too. */
    @Test
    void aWarningOfTheSourceSavesNothingUntilItIsAccepted() {
        var steps = new Steps();
        steps.check = saving -> saving.warn("name", FieldError.INVALID);
        assertThatThrownBy(() -> inTransaction(() -> gate.create(steps, "SAVE-WARN"))).isInstanceOf(Problem.class).hasMessageContaining("1 warnings");
        assertThat(names("SAVE-WARN")).isEmpty();
        steps.check = saving -> {
            saving.warn("name", FieldError.INVALID);
            saving.wrong("taxId", FieldError.MISSING);
        };
        assertThatThrownBy(() -> inTransaction(() -> gate.create(steps, "SAVE-WARN"))).hasMessageContaining("taxId NotNull");
    }

    @Test
    void anOldVersionStopsBeforeAnythingIsChanged() {
        var steps = new Steps();
        var made = inTransaction(() -> gate.create(steps, "SAVE-STALE"));
        steps.ran.clear();
        assertThatThrownBy(() -> inTransaction(() -> gate.update(steps, made.getId(), 7, "Late"))).isInstanceOf(Problem.class);
        assertThat(steps.ran).isEmpty();
    }

    @Test
    void oneRecordIsDeletedWithItsStepsAndItsOptions() {
        var steps = new Steps();
        var made = inTransaction(() -> gate.create(steps, "SAVE-GONE"));
        steps.ran.clear();
        delete(steps, made, 0);
        assertThat(steps.option.ran).containsExactly("check delete", "option check delete USUAL", "after delete, left 0", "option after delete USUAL");
        assertThat(steps.ran).isEmpty();
        assertThat(names("SAVE-GONE")).isEmpty();
        assertThatThrownBy(() -> delete(steps, made, 0)).isInstanceOf(Problem.class);
    }

    @Test
    void anOptionOrAnOldVersionKeepsARecordFromBeingDeleted() {
        var steps = new Steps();
        var made = inTransaction(() -> gate.create(steps, "SAVE-STAYS"));
        assertThatThrownBy(() -> delete(steps, made, 7)).isInstanceOf(Problem.class);
        assertThat(steps.option.ran).isEmpty();
        steps.option.check = saving -> saving.wrong("name", FieldError.IN_USE);
        assertThatThrownBy(() -> delete(steps, made, 0)).isInstanceOf(Problem.class).hasMessage("name inUse");
        steps.option.check = saving -> saving.warn("name", FieldError.IN_USE);
        assertThatThrownBy(() -> delete(steps, made, 0)).hasMessageContaining("1 warnings");
        steps.option.check = saving -> {};
        steps.after = saving -> {
            throw new IllegalStateException("on purpose");
        };
        assertThatThrownBy(() -> delete(steps, made, 0)).hasMessage("on purpose");
        assertThat(names("SAVE-STAYS")).hasSize(1);
    }

    @Test
    void whatFailsAfterwardsSavesNothing() {
        var steps = new Steps();
        steps.after = saving -> {
            throw new IllegalStateException("on purpose");
        };
        assertThatThrownBy(() -> inTransaction(() -> gate.create(steps, "SAVE-AFTER"))).hasMessage("on purpose");
        assertThat(names("SAVE-AFTER")).isEmpty();
    }

    @Test
    void theRecordCannotBeChangedAfterItWasChecked() {
        var steps = new Steps();
        steps.after = saving -> saving.record().setName("Unchecked");
        assertThatThrownBy(() -> inTransaction(() -> gate.create(steps, "SAVE-AGAIN"))).hasMessageContaining("after it was checked");
        assertThat(names("SAVE-AGAIN")).isEmpty();
    }

    @Test
    void aSaveNeedsATransactionThatWrites() {
        var steps = new Steps();
        assertThatThrownBy(() -> TenantContext.call("acme", () -> gate.create(steps, "SAVE-NONE"))).hasMessageContaining("@Transactional");
        var reading = new TransactionTemplate(transactions);
        reading.setReadOnly(true);
        assertThatThrownBy(() -> TenantContext.call("acme", () -> reading.execute(status -> gate.create(steps, "SAVE-NONE"))))
                .hasMessageContaining("@Transactional");
        assertThat(steps.ran).isEmpty();
    }

    /** ADR 0042. */
    @Test
    void aCallerAddsLogicInTheMiddleOfASave() {
        var steps = new Steps();
        var call = gate.with(steps).before(saving -> {
            steps.ran.add("added before");
            saving.record().setName("Filled in");
        }).before(saving -> steps.ran.add("added before, " + saving.record().getName())).check(saving -> steps.ran.add("added check"))
                .after(saving -> steps.ran.add("added after, id " + (saving.record().getId() != null)));
        var made = inTransaction(() -> call.create("WITH-ORDER"));
        assertThat(steps.ran).containsExactly("create", "calculate", "added before", "added before, Filled in", "check new", "added check", "lines, id true", "after", "added after, id true");
        assertThat(names("WITH-ORDER")).containsExactly("Filled in");
        steps.ran.clear();
        inTransaction(() -> gate.with(steps).after(saving -> steps.ran.add("added after")).update(made.getId(), 0, "Renamed"));
        assertThat(steps.ran).containsExactly("change", "calculate", "check stored", "lines, id true", "after", "added after");
        assertThat(names("WITH-ORDER")).containsExactly("Renamed");
    }

    @Test
    void whatACallerRefusesIsToldWithAllElseAndNothingIsSaved() {
        var steps = new Steps();
        steps.check = saving -> saving.wrong("name", FieldError.INVALID);
        var call = gate.with(steps).check(saving -> saving.wrong("taxId", FieldError.MISSING)).check(saving -> saving.wrong("phone", FieldError.MISSING));
        assertThatThrownBy(() -> inTransaction(() -> call.create("WITH-CHECK"))).isInstanceOf(Problem.class)
                .hasMessage("name invalid, taxId NotNull, phone NotNull");
        var asking = gate.with(new Steps()).check(saving -> saving.warn("name", FieldError.INVALID));
        assertThatThrownBy(() -> inTransaction(() -> asking.create("WITH-CHECK"))).hasMessageContaining("1 warnings");
        assertThat(names("WITH-CHECK")).isEmpty();
    }

    @Test
    void aCallerSavesASecondRecordOrNone() {
        var call = gate.with(new Steps()).after(saving -> gate.create(new Steps(), saving.record().getCode() + "-B"));
        inTransaction(() -> call.create("WITH-TWO"));
        assertThat(names("WITH-TWO")).hasSize(1);
        assertThat(names("WITH-TWO-B")).hasSize(1);
        var failing = call.after(saving -> {
            throw new IllegalStateException("on purpose");
        });
        assertThatThrownBy(() -> inTransaction(() -> failing.create("WITH-NONE"))).hasMessage("on purpose");
        assertThat(names("WITH-NONE")).isEmpty();
        assertThat(names("WITH-NONE-B")).isEmpty();
        // The call that it was made from did not get its logic.
        inTransaction(() -> call.create("WITH-AGAIN"));
        assertThat(names("WITH-AGAIN-B")).hasSize(1);
    }

    @Test
    void aCallerCannotChangeWhatWasChecked() {
        var call = gate.with(new Steps()).after(saving -> saving.record().setName("Unchecked"));
        assertThatThrownBy(() -> inTransaction(() -> call.create("WITH-LATE"))).hasMessageContaining("after it was checked");
        assertThat(names("WITH-LATE")).isEmpty();
    }

    @Test
    void logicForDeletingIsItsOwn() {
        var steps = new Steps();
        var made = inTransaction(() -> gate.create(steps, "WITH-GONE"));
        var ran = steps.option.ran;
        var call = gate.with(steps).before(saving -> ran.add("before")).check(saving -> ran.add("check")).after(saving -> ran.add("after"))
                .checkDelete(saving -> ran.add("added check delete")).afterDelete(saving -> ran.add("added after delete"));
        var refusing = call.checkDelete(saving -> saving.wrong("name", FieldError.IN_USE));
        assertThatThrownBy(() -> inTransaction(() -> {
            refusing.delete(made.getId(), 0);
            return null;
        })).hasMessage("name inUse");
        ran.clear();
        inTransaction(() -> {
            call.delete(made.getId(), 0);
            return null;
        });
        assertThat(ran).containsExactly("check delete", "added check delete", "option check delete USUAL", "after delete, left 0", "added after delete", "option after delete USUAL");
        assertThat(names("WITH-GONE")).isEmpty();
    }
}
