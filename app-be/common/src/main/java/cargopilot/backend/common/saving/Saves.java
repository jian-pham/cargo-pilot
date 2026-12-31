package cargopilot.backend.common.saving;

import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.port.RuleSource;
import cargopilot.backend.common.saving.port.AcceptedWarnings;
import cargopilot.backend.common.settings.CompanySettings;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * The one way to save or delete a business record (ADR 0035): open, fill in, calculate, check, write, after. A module gives its {@link SaveSteps} and cannot
 * leave a step out. The rules of the system administrator fill in and check after the source, and never write. The service opens the transaction, because the catalog has another database than the companies.
 */
@Component
public class Saves {
    private final SaveChecks checks;
    private final OptSteps options;

    Saves(RuleSource source, CompanySettings settings, Choices choices, AcceptedWarnings accepted, CompanyLogic logic) {
        this.options = new OptSteps(logic);
        this.checks = new SaveChecks(source, settings, choices, accepted, options);
    }

    public <N, E extends BaseEntity> E create(SaveSteps<N, ?, E> steps, N body) {
        requireTransaction(steps);
        return finish(steps, new Saving<>(null, steps.create(body), null, null));
    }

    /** @param version of the record that the user saw */
    public <C, E extends BaseEntity> E change(SaveSteps<?, C, E> steps, long id, int version, C body) {
        requireTransaction(steps);
        E record = steps.find(id);
        Problem.checkVersion(version, record.getVersion());
        var saving = Saving.opened(null, record, steps);
        steps.change(record, body);
        return finish(steps, saving);
    }

    private <E extends BaseEntity> E finish(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        var demands = checks.demandsOf(steps);
        checks.check(steps, saving, demands);
        checks.refuse(steps, List.of(saving), List.of(), saving.allWrong(), List.of(), demands);
        SaveWriter.write(steps, List.of(saving), List.of(), options);
        return saving.record();
    }

    /** @param version of the record that the user saw */
    public <E extends BaseEntity> void delete(SaveSteps<?, ?, E> steps, long id, int version) {
        requireTransaction(steps);
        E record = steps.find(id);
        Problem.checkVersion(version, record.getVersion());
        var deleted = List.of(Saving.opened(null, record, steps));
        deleted.forEach(saving -> checks.checkDelete(steps, saving));
        checks.refuse(steps, List.of(), deleted, deleted.getFirst().allWrong(), List.of(), Demands.NONE);
        SaveWriter.write(steps, List.of(), deleted, options);
    }

    /**
     * Saves a whole table, or nothing of it (ADR 0030). Every row is filled in and checked before the first one is written, so one answer
     * names all that is wrong.
     *
     * @return the added records, then the changed ones, in the order in which they were sent
     */
    public <N, C extends StoredRow, E extends BaseEntity> List<E> saveTable(TableSteps<N, C, E> steps, TableChanges<N, C> sent) {
        requireTransaction(steps);
        var rows = new TableRows<>(steps, sent);
        var saved = rows.saved();
        var deleted = rows.deleted();
        var demands = checks.demandsOf(steps);
        // What could not be filled in is half a record, and its checks would say what is not so.
        saved.stream().filter(saving -> saving.allWrong().isEmpty()).forEach(saving -> TableRows.unlessRefused(saving, one -> checks.check(steps, one, demands)));
        deleted.stream().filter(saving -> saving.record() != null).forEach(saving -> TableRows.unlessRefused(saving, one -> checks.checkDelete(steps, one)));
        steps.checkTable(rows.table());
        var wrong = Stream.concat(saved.stream(), deleted.stream()).flatMap(saving -> saving.allWrong().stream()).toList();
        checks.refuse(steps, saved, deleted, wrong, rows.stale(), demands);
        SaveWriter.write(steps, saved, deleted, options);
        return saved.stream().map(Saving::record).toList();
    }

    /** Without one, a step that fails would leave the steps before it saved. */
    private static void requireTransaction(SaveSteps<?, ?, ?> steps) {
        if (!TransactionSynchronizationManager.isActualTransactionActive() || TransactionSynchronizationManager.isCurrentTransactionReadOnly()) {
            throw new IllegalStateException("saving a " + steps.name() + " needs @Transactional on the method of the service");
        }
    }
}
