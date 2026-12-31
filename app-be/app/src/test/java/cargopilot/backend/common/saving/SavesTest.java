package cargopilot.backend.common.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.RecordStore;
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
class SavesTest extends RunningApplication {
    @Autowired
    Saves saves;

    @Autowired
    TradePartnerStore partners;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    PlatformTransactionManager transactions;

    /** The body is the name; a new record gets it as its code too. */
    private class Steps implements SaveSteps<String, String, TradePartner> {
        final List<String> ran = new ArrayList<>();
        Consumer<Saving<TradePartner>> check = saving -> {};
        Consumer<Saving<TradePartner>> after = saving -> {};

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
        var made = inTransaction(() -> saves.create(steps, "SAVE-ORDER"));
        assertThat(steps.ran).containsExactly("create", "calculate", "check new", "lines, id true", "after");
        steps.ran.clear();
        var changed = inTransaction(() -> saves.change(steps, made.getId(), 0, "Renamed"));
        assertThat(steps.ran).containsExactly("change", "calculate", "check stored", "lines, id true", "after");
        assertThat(changed.getVersion()).isEqualTo(1);
        assertThat(names("SAVE-ORDER")).containsExactly("Renamed");
    }

    @Test
    void aCheckNamesEverythingThatIsWrongAndNothingIsSaved() {
        var steps = new Steps();
        var made = inTransaction(() -> saves.create(steps, "SAVE-CHECK"));
        steps.ran.clear();
        steps.check = saving -> {
            saving.wrong("name", FieldError.INVALID);
            saving.wrong("taxId", FieldError.MISSING);
        };
        assertThatThrownBy(() -> inTransaction(() -> saves.change(steps, made.getId(), 0, "Wrong"))).isInstanceOf(Problem.class)
                .hasMessageContaining("name invalid").hasMessageContaining("taxId NotNull");
        assertThat(steps.ran).containsExactly("change", "calculate", "check stored");
        assertThat(names("SAVE-CHECK")).containsExactly("SAVE-CHECK");
    }

    /** Without a request nobody can accept anything, so a job that saves is refused too. */
    @Test
    void aWarningOfTheSourceSavesNothingUntilItIsAccepted() {
        var steps = new Steps();
        steps.check = saving -> saving.warn("name", FieldError.INVALID);
        assertThatThrownBy(() -> inTransaction(() -> saves.create(steps, "SAVE-WARN"))).isInstanceOf(Problem.class).hasMessageContaining("1 warnings");
        assertThat(names("SAVE-WARN")).isEmpty();
        steps.check = saving -> {
            saving.warn("name", FieldError.INVALID);
            saving.wrong("taxId", FieldError.MISSING);
        };
        assertThatThrownBy(() -> inTransaction(() -> saves.create(steps, "SAVE-WARN"))).hasMessageContaining("taxId NotNull");
    }

    @Test
    void anOldVersionStopsBeforeAnythingIsChanged() {
        var steps = new Steps();
        var made = inTransaction(() -> saves.create(steps, "SAVE-STALE"));
        steps.ran.clear();
        assertThatThrownBy(() -> inTransaction(() -> saves.change(steps, made.getId(), 7, "Late"))).isInstanceOf(Problem.class);
        assertThat(steps.ran).isEmpty();
    }

    @Test
    void whatFailsAfterwardsSavesNothing() {
        var steps = new Steps();
        steps.after = saving -> {
            throw new IllegalStateException("on purpose");
        };
        assertThatThrownBy(() -> inTransaction(() -> saves.create(steps, "SAVE-AFTER"))).hasMessage("on purpose");
        assertThat(names("SAVE-AFTER")).isEmpty();
    }

    @Test
    void theRecordCannotBeChangedAfterItWasChecked() {
        var steps = new Steps();
        steps.after = saving -> saving.record().setName("Unchecked");
        assertThatThrownBy(() -> inTransaction(() -> saves.create(steps, "SAVE-AGAIN"))).hasMessageContaining("after it was checked");
        assertThat(names("SAVE-AGAIN")).isEmpty();
    }

    @Test
    void aSaveNeedsATransactionThatWrites() {
        var steps = new Steps();
        assertThatThrownBy(() -> TenantContext.call("acme", () -> saves.create(steps, "SAVE-NONE"))).hasMessageContaining("@Transactional");
        var reading = new TransactionTemplate(transactions);
        reading.setReadOnly(true);
        assertThatThrownBy(() -> TenantContext.call("acme", () -> reading.execute(status -> saves.create(steps, "SAVE-NONE"))))
                .hasMessageContaining("@Transactional");
        assertThat(steps.ran).isEmpty();
    }
}
