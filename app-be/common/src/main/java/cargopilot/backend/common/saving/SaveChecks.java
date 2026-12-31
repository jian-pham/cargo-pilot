package cargopilot.backend.common.saving;

import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import cargopilot.backend.common.rules.port.RuleSource;
import cargopilot.backend.common.saving.port.AcceptedWarnings;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/** Decides whether what is filled in may be saved: by the source, by the rules of the system administrator, and by what the company requires. */
class SaveChecks {
    private final RuleSource source;
    private final CompanySettings settings;
    private final Choices choices;
    private final AcceptedWarnings accepted;
    private final OptSteps options;

    SaveChecks(RuleSource source, CompanySettings settings, Choices choices, AcceptedWarnings accepted, OptSteps options) {
        this.source = source;
        this.settings = settings;
        this.choices = choices;
        this.accepted = accepted;
        this.options = options;
    }

    Demands demandsOf(SaveSteps<?, ?, ?> steps) {
        String program = steps.fields().program();
        return program == null ? Demands.NONE : new Demands(
                source.rulesOf(program).stream().filter(rule -> rule.countsFor(TenantContext.current()) && rule.isKnownTo(steps.fields())).toList(),
                settings.requiredFields(program), choices.fieldsOf(program));
    }

    /** What the rules fill in, what the source and the logic options work out from it, then every check, that of the source first. */
    <E extends BaseEntity> void check(SaveSteps<?, ?, E> steps, Saving<E> saving, Demands demands) {
        demands.rules(RuleAction.FILL).filter(rule -> isMet(rule, steps, saving)).forEach(rule -> steps.fields().fill(saving.record(), rule.field(), rule.value()));
        steps.calculate(saving);
        options.before(steps, saving);
        steps.check(saving);
        options.check(steps, saving);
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

    /** The rules say nothing here: they are about what a record becomes. */
    <E extends BaseEntity> void checkDelete(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.checkDelete(saving);
        options.checkDelete(steps, saving);
    }

    /** Warnings are only looked at when nothing is refused. */
    <E extends BaseEntity> void refuse(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, List<Saving<E>> deleted, List<FieldError> wrong, List<FieldError> stale, Demands demands) {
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
    private <E extends BaseEntity> List<FieldError> warningsOf(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, List<Saving<E>> deleted, Demands demands) {
        var passedOver = accepted.ofThisCall();
        var asked = demands.rules(RuleAction.WARN).filter(rule -> !passedOver.contains(String.valueOf(rule.id()))).toList();
        var saved = rows.stream().flatMap(row -> Stream.concat(said(row, passedOver), asked.stream().filter(rule -> isMet(rule, steps, row)).map(rule -> row.inRow(rule.refusal()))));
        return Stream.concat(saved, deleted.stream().flatMap(row -> said(row, passedOver))).toList();
    }

    private static Stream<FieldError> said(Saving<?> row, Collection<String> passedOver) {
        return row.allWarnings().stream().filter(warning -> !passedOver.contains(warning.code()));
    }

    /** Asked of the record as it is now, because a rule before this one may have filled something in. */
    private static <E extends BaseEntity> boolean isMet(Rule rule, SaveSteps<?, ?, E> steps, Saving<E> saving) {
        return rule.isMet(saving.before(), steps.fields().valuesOf(saving.record()));
    }
}
