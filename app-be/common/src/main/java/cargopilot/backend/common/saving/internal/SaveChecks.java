package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import cargopilot.backend.common.rules.port.RuleSource;
import cargopilot.backend.common.saving.port.AcceptedWarnings;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/** What the system administrator and the company set for a record, and whether it may be saved after everybody had their say. */
public class SaveChecks {
    private final RuleSource source;
    private final CompanySettings settings;
    private final Choices choices;
    private final AcceptedWarnings accepted;

    public SaveChecks(RuleSource source, CompanySettings settings, Choices choices, AcceptedWarnings accepted) {
        this.source = source;
        this.settings = settings;
        this.choices = choices;
        this.accepted = accepted;
    }

    public Demands demandsOf(SaveSteps<?, ?, ?> steps) {
        String program = steps.fields().program();
        return program == null ? Demands.NONE : new Demands(
                source.rulesOf(program).stream().filter(rule -> rule.countsFor(TenantContext.current()) && rule.isKnownTo(steps.fields())).toList(),
                settings.requiredFields(program), choices.fieldsOf(program));
    }

    public <E extends BaseEntity> void fillIn(SaveSteps<?, ?, E> steps, SavingRecord<E> saving, Demands demands) {
        demands.rules(RuleAction.FILL).filter(rule -> isMet(rule, steps, saving)).forEach(rule -> steps.fields().fill(saving.record(), rule.field(), rule.value()));
    }

    /** What the company requires, the choice lists, then the rules that refuse. After the source and the logic options, which have said what is wrong already. */
    public <E extends BaseEntity> void check(SaveSteps<?, ?, E> steps, SavingRecord<E> saving, Demands demands) {
        var now = steps.fields().valuesOf(saving.record());
        checkRequired(now, saving, demands);
        checkChoices(now, saving, demands);
        demands.rules(RuleAction.REFUSE).filter(rule -> isMet(rule, steps, saving)).forEach(rule -> saving.wrong(rule.refusal()));
    }

    /** What the company requires (settings.md). After the rules filled in, because what they fill in counts as filled. */
    private static void checkRequired(Map<String, String> now, SavingRecord<?> saving, Demands demands) {
        now.forEach((field, value) -> {
            if (demands.required().contains(field) && value.isBlank() && !saving.isWrong(field)) {
                saving.wrong(field, FieldError.MISSING);
            }
        });
    }

    /** A new choice must be one that the list offers. One that the record had already stays, also when it is inactive by now (choice-lists.md). */
    private void checkChoices(Map<String, String> now, SavingRecord<?> saving, Demands demands) {
        demands.lists().forEach((field, list) -> {
            String code = now.getOrDefault(field, "");
            boolean same = !saving.added() && code.equals(saving.before().get(field));
            if (!code.isEmpty() && !same && !saving.isWrong(field) && !choices.offers(list, code)) {
                saving.wrong(field, FieldError.INVALID);
            }
        });
    }

    /**
     * Saves nothing when anything is wrong. Warnings are only looked at when nothing is refused.
     *
     * @param stale rows that somebody else changed first
     */
    public <E extends BaseEntity> void refuse(SaveSteps<?, ?, E> steps, List<SavingRecord<E>> rows, List<SavingRecord<E>> deleted, List<FieldError> stale, Demands demands) {
        var wrong = Stream.concat(rows.stream(), deleted.stream()).flatMap(row -> row.allWrong().stream()).toList();
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
        var warnings = warningsOf(steps, rows, deleted, demands);
        if (!warnings.isEmpty()) {
            throw Problem.warnings(warnings);
        }
    }

    /** Without those that the caller accepted. */
    private <E extends BaseEntity> List<FieldError> warningsOf(SaveSteps<?, ?, E> steps, List<SavingRecord<E>> rows, List<SavingRecord<E>> deleted, Demands demands) {
        var passedOver = accepted.ofThisCall();
        var asked = demands.rules(RuleAction.WARN).filter(rule -> !passedOver.contains(String.valueOf(rule.id()))).toList();
        var saved = rows.stream().flatMap(row -> Stream.concat(said(row, passedOver), asked.stream().filter(rule -> isMet(rule, steps, row)).map(rule -> row.inRow(rule.refusal()))));
        return Stream.concat(saved, deleted.stream().flatMap(row -> said(row, passedOver))).toList();
    }

    private static Stream<FieldError> said(SavingRecord<?> row, Collection<String> passedOver) {
        return row.allWarnings().stream().filter(warning -> !passedOver.contains(warning.code()));
    }

    /** Asked of the record as it is now, because a rule before this one may have filled something in. */
    private static <E extends BaseEntity> boolean isMet(Rule rule, SaveSteps<?, ?, E> steps, SavingRecord<E> saving) {
        return rule.isMet(saving.before(), steps.fields().valuesOf(saving.record()));
    }
}
