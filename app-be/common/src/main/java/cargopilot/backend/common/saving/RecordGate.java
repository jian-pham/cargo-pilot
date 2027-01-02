package cargopilot.backend.common.saving;

import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.port.RuleSource;
import cargopilot.backend.common.saving.internal.Additions;
import cargopilot.backend.common.saving.internal.Demands;
import cargopilot.backend.common.saving.internal.OpenSave;
import cargopilot.backend.common.saving.internal.OptSteps;
import cargopilot.backend.common.saving.internal.SaveChecks;
import cargopilot.backend.common.saving.internal.SaveWriter;
import cargopilot.backend.common.saving.internal.SavingRecord;
import cargopilot.backend.common.saving.internal.SystemSteps;
import cargopilot.backend.common.saving.internal.TableRows;
import cargopilot.backend.common.saving.port.AcceptedWarnings;
import cargopilot.backend.common.saving.port.SeenChoices;
import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.SystemStep;
import cargopilot.backend.common.saving.step.ViewStep;
import cargopilot.backend.common.saving.table.StoredRow;
import cargopilot.backend.common.saving.table.TableChanges;
import cargopilot.backend.common.saving.table.TableSteps;
import cargopilot.backend.common.settings.CompanySettings;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * The one way to create, update, delete and view a business record, and to run an action on it (ADR 0035, 0039). Each method shows its order from top to
 * bottom: open, before, check, write, after. A module gives its {@link SaveSteps} and cannot leave a step out. The rules of the system administrator fill in
 * and check after the source, and never write. The service opens the transaction, because the catalog has another database than the companies.
 * A save inside another one is refused when it comes back to a record that is being saved, or goes too deep: {@link OpenSave}.
 */
@Component
public class RecordGate {
    private final SaveChecks checks;
    private final OptSteps options;
    private final SystemSteps system;
    private final SeenChoices seen;

    RecordGate(RuleSource source, CompanySettings settings, Choices choices, AcceptedWarnings accepted, SeenChoices seen, CompanyLogic logic, List<SystemStep> system) {
        this.checks = new SaveChecks(source, settings, choices, accepted);
        this.options = new OptSteps(logic);
        this.system = new SystemSteps(system);
        this.seen = seen;
    }

    /**
     * Logic that only one method of a service needs, in the middle of the save (ADR 0042): {@code gate.with(steps).before(…).check(…).after(…).create(body, answers)}.
     * What every save of the record needs belongs in its {@link SaveSteps}, and what companies do differently in an option.
     */
    public <N, C, E extends BaseEntity> SaveCall<N, C, E> with(SaveSteps<N, C, E> steps) {
        return new SaveCall<>(this, steps, Additions.none());
    }

    public <N, C extends StoredRow, E extends BaseEntity> TableCall<N, C, E> with(TableSteps<N, C, E> steps) {
        return new TableCall<>(this, steps, Additions.none());
    }

    public <E extends BaseEntity> ActionCall<E> with(RecordAction<E> action) {
        return new ActionCall<>(this, action, Additions.none());
    }

    public <N, E extends BaseEntity> E create(SaveSteps<N, ?, E> steps, N body) {
        requireTransaction(steps);
        try (var open = OpenSave.enter(steps, Set.of())) {
            var saving = SavingRecord.added(null, steps.create(body));
            open.makes(List.of(saving));
            options.keepChoices(steps, saving);
            requireSeen(open, steps, saving);
            var demands = checks.demandsOf(steps);
            before(steps, saving, demands);
            check(steps, saving, demands);
            checks.refuse(steps, List.of(saving), List.of(), List.of(), demands);
            SaveWriter.write(steps, List.of(saving), List.of());
            after(steps, List.of(saving), List.of());
            return saving.record();
        }
    }

    /** @param version of the record that the user saw */
    public <C, E extends BaseEntity> E update(SaveSteps<?, C, E> steps, long id, int version, C body) {
        requireTransaction(steps);
        try (var open = OpenSave.enter(steps, Set.of(id))) {
            E record = find(steps, id, version);
            var saving = SavingRecord.opened(null, SavingRecord.UPDATE, record, steps.fields(), steps.remember(record));
            requireSeen(open, steps, saving);
            steps.change(record, body);
            var demands = checks.demandsOf(steps);
            before(steps, saving, demands);
            check(steps, saving, demands);
            checks.refuse(steps, List.of(saving), List.of(), List.of(), demands);
            SaveWriter.write(steps, List.of(saving), List.of());
            after(steps, List.of(saving), List.of());
            return record;
        }
    }

    /** @param version of the record that the user saw */
    public <E extends BaseEntity> void delete(SaveSteps<?, ?, E> steps, long id, int version) {
        requireTransaction(steps);
        try (var open = OpenSave.enter(steps, Set.of(id))) {
            E record = find(steps, id, version);
            var saving = SavingRecord.opened(null, SavingRecord.DELETE, record, steps.fields(), steps.remember(record));
            requireSeen(open, steps, saving);
            checkDelete(steps, saving);
            checks.refuse(steps, List.of(), List.of(saving), List.of(), Demands.NONE);
            SaveWriter.write(steps, List.of(), List.of(saving));
            after(steps, List.of(), List.of(saving));
        }
    }

    /**
     * Saves a whole table, or nothing of it (ADR 0030). Every row is filled in and checked before the first one is written, so one answer
     * names all that is wrong.
     *
     * @return the added records, then the changed ones, in the order in which they were sent
     */
    public <N, C extends StoredRow, E extends BaseEntity> List<E> saveTable(TableSteps<N, C, E> steps, TableChanges<N, C> sent) {
        requireTransaction(steps);
        try (var open = OpenSave.enter(steps, sent.storedIds())) {
            var rows = new TableRows<>(steps, sent);
            var saved = rows.saved();
            var deleted = rows.deleted();
            open.makes(saved);
            var demands = checks.demandsOf(steps);
            // What could not be filled in is half a record, and its checks would say what is not so.
            saved.stream().filter(saving -> !saving.isRefused()).forEach(saving -> TableRows.unlessRefused(saving, one -> {
                options.keepChoices(steps, one);
                before(steps, one, demands);
                check(steps, one, demands);
            }));
            deleted.stream().filter(saving -> saving.record() != null).forEach(saving -> TableRows.unlessRefused(saving, one -> checkDelete(steps, one)));
            steps.checkTable(rows.table());
            checks.refuse(steps, saved, deleted, rows.stale(), demands);
            SaveWriter.write(steps, saved, deleted);
            after(steps, saved, deleted);
            return saved.stream().map(SavingRecord::record).toList();
        }
    }

    /**
     * Runs an action, such as confirm, in the order of every save. It has checks and options of its own; those of the record's save do not run.
     * What the system administrator and the company set counts for what the action itself brings about, see {@link RecordAction}.
     *
     * @param version of the record that the user saw
     */
    public <E extends BaseEntity> E run(RecordAction<E> action, long id, int version) {
        var steps = action.steps();
        requireTransaction(steps);
        try (var open = OpenSave.enter(steps, Set.of(id))) {
            E record = find(steps, id, version);
            options.requireKept(action, record);
            var saving = SavingRecord.opened(null, action.name(), record, steps.fields(), action.remember(record));
            action.change(saving);
            options.before(action, saving);
            action.check(saving);
            options.check(saving);
            var demands = checks.demandsOf(steps).broughtAbout(saving.before());
            checks.check(steps, saving, demands);
            system.check(steps, saving);
            checks.refuse(steps, List.of(saving), List.of(), List.of(), demands);
            SaveWriter.write(steps.repository(), saving);
            action.after(saving);
            options.after(saving);
            system.after(steps, saving);
            SaveWriter.requireUnchanged(steps, List.of(saving));
            return record;
        }
    }

    /** As {@link #create(SaveSteps, Object)}, and answers the caller. So do the next ones: whoever answers a user takes these, and no option is forgotten. */
    public <N, E extends BaseEntity, R> R create(SaveSteps<N, ?, E> steps, N body, Answers<E, R> answers) {
        return view(steps, create(steps, body), answers);
    }

    public <C, E extends BaseEntity, R> R update(SaveSteps<?, C, E> steps, long id, int version, C body, Answers<E, R> answers) {
        return view(steps, update(steps, id, version, body), answers);
    }

    public <N, C extends StoredRow, E extends BaseEntity, R> List<R> saveTable(TableSteps<N, C, E> steps, TableChanges<N, C> sent, Answers<E, R> answers) {
        return view(steps, saveTable(steps, sent), answers);
    }

    public <E extends BaseEntity, R> R run(RecordAction<E> action, long id, int version, Answers<E, R> answers) {
        return view(action.steps(), run(action, id, version), answers);
    }

    /** Answers with a stored record, which the service has loaded. What the options hide is taken out, by their {@link ViewStep}s. */
    public <E extends BaseEntity, R> R view(SaveSteps<?, ?, E> steps, E record, Answers<E, R> answers) {
        return view(steps, List.of(record), answers).getFirst();
    }

    /** The same for the rows of a list, in its order. */
    public <E extends BaseEntity, R> List<R> view(SaveSteps<?, ?, E> steps, List<E> records, Answers<E, R> answers) {
        return options.view(steps, records, answers.all(records));
    }

    /** For the answer about one record: the choice that counts for it, of every option that its save reads. Its screen is drawn by these, and sends them back as {@link SeenChoices}. */
    public <E extends BaseEntity> Map<String, String> choicesOf(SaveSteps<?, ?, E> steps, E record) {
        return options.choicesOf(steps, record);
    }

    private <E extends BaseEntity> void requireSeen(OpenSave open, SaveSteps<?, ?, E> steps, SavingRecord<E> saving) {
        if (open.isOutermost()) {
            options.requireSeen(steps, saving.record(), seen.ofThisCall());
        }
    }

    private static <E extends BaseEntity> E find(SaveSteps<?, ?, E> steps, long id, int version) {
        E record = steps.find(id);
        Problem.checkVersion(version, record.getVersion());
        return record;
    }

    private <E extends BaseEntity> void before(SaveSteps<?, ?, E> steps, SavingRecord<E> saving, Demands demands) {
        checks.fillIn(steps, saving, demands);
        steps.calculate(saving);
        options.before(steps, saving);
    }

    private <E extends BaseEntity> void check(SaveSteps<?, ?, E> steps, SavingRecord<E> saving, Demands demands) {
        steps.check(saving);
        options.check(saving);
        checks.check(steps, saving, demands);
        system.check(steps, saving);
    }

    /** The rules say nothing here: they are about what a record becomes. */
    private <E extends BaseEntity> void checkDelete(SaveSteps<?, ?, E> steps, SavingRecord<E> saving) {
        steps.checkDelete(saving);
        options.checkDelete(steps, saving);
        system.check(steps, saving);
    }

    private <E extends BaseEntity> void after(SaveSteps<?, ?, E> steps, List<SavingRecord<E>> saved, List<SavingRecord<E>> deleted) {
        saved.forEach(saving -> {
            steps.after(saving);
            options.after(saving);
            system.after(steps, saving);
        });
        deleted.forEach(saving -> {
            steps.afterDelete(saving);
            options.afterDelete(saving);
            system.after(steps, saving);
        });
        SaveWriter.requireUnchanged(steps, saved);
    }

    /** Without one, a step that fails would leave the steps before it saved. */
    private static void requireTransaction(SaveSteps<?, ?, ?> steps) {
        if (!TransactionSynchronizationManager.isActualTransactionActive() || TransactionSynchronizationManager.isCurrentTransactionReadOnly()) {
            throw new IllegalStateException("saving a " + steps.name() + " needs @Transactional on the method of the service");
        }
    }
}
