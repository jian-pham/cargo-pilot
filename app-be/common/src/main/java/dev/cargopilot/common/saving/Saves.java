package dev.cargopilot.common.saving;

import dev.cargopilot.common.choices.Choices;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.rules.Rule;
import dev.cargopilot.common.rules.RuleAction;
import dev.cargopilot.common.rules.RuleSource;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.tenancy.TenantContext;
import java.util.List;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * The one way to save a business record (ADR 0035): open, fill in, check, write, after. A module gives its {@link SaveSteps} and cannot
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

    public <N, E extends BaseEntity> E create(SaveSteps<N, ?, E> steps, N body) {
        requireTransaction(steps);
        return finish(steps, new Saving<>(steps.create(body), null));
    }

    /** @param version of the record that the user saw */
    public <C, E extends BaseEntity> E change(SaveSteps<?, C, E> steps, long id, int version, C body) {
        requireTransaction(steps);
        E record = steps.find(id);
        Problem.checkVersion(version, record.getVersion());
        var before = steps.fields().valuesOf(record);
        steps.change(record, body);
        return finish(steps, new Saving<>(record, before));
    }

    private <E extends BaseEntity> E finish(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        var rules = rulesFor(steps);
        rules.stream().filter(rule -> rule.action() == RuleAction.FILL && isMet(rule, steps, saving)).forEach(rule -> steps.fields().fill(saving.record(), rule.field(), rule.value()));
        steps.check(saving);
        checkRequired(steps, saving);
        checkChoices(steps, saving);
        rules.stream().filter(rule -> rule.action() == RuleAction.REFUSE && isMet(rule, steps, saving)).forEach(rule -> saving.wrong(rule.refusal()));
        if (!saving.allWrong().isEmpty()) {
            throw Problem.fields(saving.allWrong());
        }
        var accepted = AcceptedWarnings.ofThisCall();
        var warnings = rules.stream().filter(rule -> rule.action() == RuleAction.WARN && !accepted.contains(String.valueOf(rule.id())) && isMet(rule, steps, saving))
                .map(Rule::refusal).toList();
        if (!warnings.isEmpty()) {
            throw Problem.warnings(warnings);
        }
        var repository = steps.repository();
        // Flushed so that a refusal by the database comes before the next steps, and the answer carries the new version.
        E record = repository.saveAndFlush(saving.record());
        steps.writeLines(saving);
        repository.flush();
        int checked = record.getVersion();
        steps.after(saving);
        repository.flush();
        if (record.getVersion() != checked) {
            throw new IllegalStateException("the " + steps.name() + " " + record.getId() + " was changed after it was checked and written");
        }
        return record;
    }

    /** What the company requires (settings.md). After the rules filled in, because what they fill in counts as filled. */
    private <E extends BaseEntity> void checkRequired(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        if (steps.fields().program() == null) {
            return;
        }
        var required = settings.requiredFields(steps.fields().program());
        var now = steps.fields().valuesOf(saving.record());
        now.forEach((field, value) -> {
            if (required.contains(field) && value.isBlank() && !isWrong(saving, field)) {
                saving.wrong(field, FieldError.MISSING);
            }
        });
    }

    /** A new choice must be one that the list offers. One that the record had already stays, also when it is inactive by now (choice-lists.md). */
    private <E extends BaseEntity> void checkChoices(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        if (steps.fields().program() == null) {
            return;
        }
        var lists = choices.fieldsOf(steps.fields().program());
        if (lists.isEmpty()) {
            return;
        }
        var now = steps.fields().valuesOf(saving.record());
        lists.forEach((field, list) -> {
            String code = now.get(field);
            boolean same = !saving.added() && code.equals(saving.before().get(field));
            if (!code.isEmpty() && !same && !isWrong(saving, field) && !choices.offers(list, code)) {
                saving.wrong(field, FieldError.INVALID);
            }
        });
    }

    private static boolean isWrong(Saving<?> saving, String field) {
        return saving.allWrong().stream().anyMatch(one -> one.name().equals(field));
    }

    /** Those that count for this company, and whose fields this version has. */
    private List<Rule> rulesFor(SaveSteps<?, ?, ?> steps) {
        String program = steps.fields().program();
        return program == null ? List.of() : source.rulesOf(program).stream().filter(rule -> rule.countsFor(TenantContext.current()) && rule.isKnownTo(steps.fields())).toList();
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
