package dev.cargopilot.common.saving;

import dev.cargopilot.common.choices.Choices;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.rules.Rule;
import dev.cargopilot.common.rules.RuleAction;
import dev.cargopilot.common.rules.port.RuleSource;
import dev.cargopilot.common.saving.SavingTable.Row;
import dev.cargopilot.common.saving.adapter.web.AcceptedWarnings;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.tenancy.TenantContext;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * The one way to save a business record (ADR 0035): open, fill in, calculate, check, write, after. A module gives its {@link SaveSteps} and cannot
 * leave a step out. The rules of the system administrator fill in and check after the source, and never write. The service opens the transaction, because the catalog has another database than the companies.
 */
@Component
public class Saves {
    private final RuleSource source;
    private final CompanySettings settings;
    private final Choices choices;

    Saves(RuleSource source, CompanySettings settings, Choices choices) {
        this.source = source;
        this.settings = settings;
        this.choices = choices;
    }

    /**
     * What is set for this record outside the source. Nothing for one without {@link SaveSteps#fields}.
     *
     * @param rules that count for this company, and whose fields this version has
     * @param required by the company
     * @param lists the choice list of each field that takes a choice
     */
    private record Demands(List<Rule> rules, Set<String> required, Map<String, String> lists) {
        static final Demands NONE = new Demands(List.of(), Set.of(), Map.of());

        Stream<Rule> rules(RuleAction action) {
            return rules.stream().filter(rule -> rule.action() == action);
        }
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
        var saving = opened(steps, null, record);
        steps.change(record, body);
        return finish(steps, saving);
    }

    private <E extends BaseEntity> E finish(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        var demands = demandsOf(steps);
        check(steps, saving, demands);
        refuse(steps, List.of(saving), saving.allWrong(), List.of(), demands);
        write(steps, List.of(saving), () -> {}, () -> {});
        return saving.record();
    }

    /**
     * Saves a whole table, or nothing of it (ADR 0030). Every row is filled in and checked before the first one is written, so one answer
     * names all that is wrong.
     *
     * @return the added records, then the changed ones, in the order in which they were sent
     */
    public <N, C extends StoredRow, E extends BaseEntity> List<E> saveTable(TableSteps<N, C, E> steps, TableChanges<N, C> sent) {
        requireTransaction(steps);
        var ids = Stream.concat(sent.changed().stream(), sent.deleted().stream()).map(StoredRow::id).collect(Collectors.toSet());
        Map<Long, E> known = ids.isEmpty() ? Map.of() : steps.findAll(ids).stream().collect(Collectors.toMap(BaseEntity::getId, Function.identity()));
        // Each record once: of two rows about the same one, the second would undo the first.
        var seen = new HashSet<Long>();
        var stale = new ArrayList<FieldError>();
        var table = new SavingTable<N, C, E>(new ArrayList<>(), new ArrayList<>(), new ArrayList<>());
        for (N body : sent.added()) {
            table.added().add(new Row<>(body, made(steps, "added[" + table.added().size() + "]", body)));
        }
        for (C body : sent.changed()) {
            var saving = opened(steps, "changed[" + table.changed().size() + "]", seen.add(body.id()) ? known.get(body.id()) : null);
            table.changed().add(new Row<>(body, saving));
            if (saving.record() == null) {
                saving.wrong("id", FieldError.INVALID);
                continue;
            }
            checkVersion(body, saving, stale);
            unlessRefused(saving, one -> steps.change(one.record(), body));
        }
        for (StoredRow body : sent.deleted()) {
            var saving = opened(steps, "deleted[" + table.deleted().size() + "]", seen.add(body.id()) ? known.get(body.id()) : null);
            table.deleted().add(new Row<>(body, saving));
            if (saving.record() == null) {
                saving.wrong(Saving.FIRST_FIELD, FieldError.INVALID);
            } else {
                checkVersion(body, saving, stale);
            }
        }

        var demands = demandsOf(steps);
        var saved = Stream.concat(table.added().stream(), table.changed().stream()).<Saving<E>>map(Row::saving).toList();
        var deleted = table.deleted().stream().map(Row::saving).toList();
        // What could not be filled in is half a record, and its checks would say what is not so.
        saved.stream().filter(saving -> saving.allWrong().isEmpty()).forEach(saving -> unlessRefused(saving, one -> check(steps, one, demands)));
        deleted.stream().filter(saving -> saving.record() != null).forEach(saving -> unlessRefused(saving, steps::checkDelete));
        steps.checkTable(table);
        refuse(steps, saved, Stream.concat(saved.stream(), deleted.stream()).flatMap(saving -> saving.allWrong().stream()).toList(), stale, demands);
        write(steps, saved, () -> deleted.forEach(saving -> steps.repository().delete(saving.record())), () -> deleted.forEach(steps::afterDelete));
        return saved.stream().map(Saving::record).toList();
    }

    private static <N, E extends BaseEntity> Saving<E> made(SaveSteps<N, ?, E> steps, String row, N body) {
        try {
            return new Saving<>(row, steps.create(body), null, null);
        } catch (Problem refusal) {
            var saving = new Saving<E>(row, null, null, null);
            saving.wrong(refusal);
            return saving;
        }
    }

    /** @param record null when it is not there */
    private static <E extends BaseEntity> Saving<E> opened(SaveSteps<?, ?, E> steps, String row, E record) {
        return record == null ? new Saving<>(row, null, Map.of(), null) : new Saving<>(row, record, steps.fields().valuesOf(record), steps.remember(record));
    }

    private static void checkVersion(StoredRow sent, Saving<?> saving, List<FieldError> stale) {
        if (sent.version() != saving.record().getVersion()) {
            stale.add(saving.inRow(FieldError.of("version", FieldError.STALE)));
        }
    }

    private static <E extends BaseEntity> void unlessRefused(Saving<E> saving, Consumer<Saving<E>> step) {
        try {
            step.accept(saving);
        } catch (Problem refusal) {
            saving.wrong(refusal);
        }
    }

    /** What the rules fill in, what the source works out from it, then every check, that of the source first. */
    private <E extends BaseEntity> void check(SaveSteps<?, ?, E> steps, Saving<E> saving, Demands demands) {
        demands.rules(RuleAction.FILL).filter(rule -> isMet(rule, steps, saving)).forEach(rule -> steps.fields().fill(saving.record(), rule.field(), rule.value()));
        steps.calculate(saving);
        steps.check(saving);
        var now = steps.fields().valuesOf(saving.record());
        checkRequired(now, saving, demands);
        checkChoices(now, saving, demands);
        demands.rules(RuleAction.REFUSE).filter(rule -> isMet(rule, steps, saving)).forEach(rule -> saving.wrong(rule.refusal()));
    }

    /** What the company requires (settings.md). After the rules filled in, because what they fill in counts as filled. */
    private static void checkRequired(Map<String, String> now, Saving<?> saving, Demands demands) {
        now.forEach((field, value) -> {
            if (demands.required().contains(field) && value.isBlank() && !saving.isWrong(field)) {
                saving.wrong(field, FieldError.MISSING);
            }
        });
    }

    /** A new choice must be one that the list offers. One that the record had already stays, also when it is inactive by now (choice-lists.md). */
    private void checkChoices(Map<String, String> now, Saving<?> saving, Demands demands) {
        demands.lists().forEach((field, list) -> {
            String code = now.getOrDefault(field, "");
            boolean same = !saving.added() && code.equals(saving.before().get(field));
            if (!code.isEmpty() && !same && !saving.isWrong(field) && !choices.offers(list, code)) {
                saving.wrong(field, FieldError.INVALID);
            }
        });
    }

    /** Warnings are only looked at when nothing is refused. They are about what a record becomes, so {@code rows} has none that is deleted. */
    private static <E extends BaseEntity> void refuse(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, List<FieldError> wrong, List<FieldError> stale, Demands demands) {
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
        var accepted = AcceptedWarnings.ofThisCall();
        var asked = demands.rules(RuleAction.WARN).filter(rule -> !accepted.contains(String.valueOf(rule.id()))).toList();
        var warnings = rows.stream().flatMap(row -> Stream.concat(row.allWarnings().stream().filter(warning -> !accepted.contains(warning.code())),
                asked.stream().filter(rule -> isMet(rule, steps, row)).map(rule -> row.inRow(rule.refusal())))).toList();
        if (!warnings.isEmpty()) {
            throw Problem.warnings(warnings);
        }
    }

    private static <E extends BaseEntity> void write(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, Runnable delete, Runnable afterDelete) {
        var repository = steps.repository();
        // Flushed once, with the last row, so that a refusal by the database comes before the next steps, and the answer carries the new version.
        for (int i = 0; i < rows.size(); i++) {
            E record = rows.get(i).record();
            if (i < rows.size() - 1) {
                repository.save(record);
            } else {
                repository.saveAndFlush(record);
            }
        }
        rows.forEach(steps::writeLines);
        // Last, so that a record can be emptied and deleted in one save (ADR 0030).
        delete.run();
        repository.flush();
        var checked = rows.stream().map(row -> row.record().getVersion()).toList();
        rows.forEach(steps::after);
        afterDelete.run();
        repository.flush();
        for (int i = 0; i < rows.size(); i++) {
            E record = rows.get(i).record();
            if (record.getVersion() != checked.get(i)) {
                throw new IllegalStateException("the " + steps.name() + " " + record.getId() + " was changed after it was checked and written");
            }
        }
    }

    private Demands demandsOf(SaveSteps<?, ?, ?> steps) {
        String program = steps.fields().program();
        return program == null ? Demands.NONE : new Demands(
                source.rulesOf(program).stream().filter(rule -> rule.countsFor(TenantContext.current()) && rule.isKnownTo(steps.fields())).toList(),
                settings.requiredFields(program), choices.fieldsOf(program));
    }

    /** Asked of the record as it is now, because a rule before this one may have filled something in. */
    private static <E extends BaseEntity> boolean isMet(Rule rule, SaveSteps<?, ?, E> steps, Saving<E> saving) {
        return rule.isMet(saving.before(), steps.fields().valuesOf(saving.record()));
    }

    /** Without one, a step that fails would leave the steps before it saved. */
    private static void requireTransaction(SaveSteps<?, ?, ?> steps) {
        if (!TransactionSynchronizationManager.isActualTransactionActive() || TransactionSynchronizationManager.isCurrentTransactionReadOnly()) {
            throw new IllegalStateException("saving a " + steps.name() + " needs @Transactional on the method of the service");
        }
    }
}
