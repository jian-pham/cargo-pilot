package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.catalog.application.dto.program.RuleTrial;
import cargopilot.backend.catalog.application.dto.program.RuleTrialResponse;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Objects;
import org.springframework.stereotype.Component;

/** What a rule would do to values that somebody typed. Reads and writes no record. */
@Component
class RuleTrials {
    private final RuleChecks checks;

    RuleTrials(RuleChecks checks) {
        this.checks = checks;
    }

    RuleTrialResponse attempt(RuleTrial body, RecordFields<?> fields, Locale locale) {
        var rule = body.rule();
        requireRight(rule, fields);
        if (!rule.isMet(body.before(), body.now())) {
            return new RuleTrialResponse(false, null, null);
        }
        return rule.action() == RuleAction.FILL ? new RuleTrialResponse(true, rule.value(), null)
                : new RuleTrialResponse(true, null, Names.in(locale, Objects.requireNonNullElse(rule.message(), ""), rule.messages()));
    }

    /** Only what the answer depends on: the rule may still have no name. */
    private void requireRight(Rule rule, RecordFields<?> fields) {
        if (rule.action() == null) {
            throw Problem.field("rule.action", FieldError.MISSING);
        }
        var wrong = new ArrayList<FieldError>();
        checks.checkConditions("rule", rule, fields, wrong);
        if (rule.action() == RuleAction.FILL) {
            checks.checkValue("rule", rule.field(), rule.value(), fields, wrong);
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
    }
}
