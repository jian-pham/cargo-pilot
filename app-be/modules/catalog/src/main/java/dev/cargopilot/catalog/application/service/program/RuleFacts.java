package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.application.service.audit.AuditTexts;
import dev.cargopilot.common.rules.RuleSet;
import java.util.stream.Collectors;

/** @param rules only those that the other version does not have like this */
record RuleFacts(String code, String rules) {
    static RuleFacts of(String program, RuleSet version, RuleSet other) {
        return new RuleFacts(program, version.rules().stream().filter(rule -> !other.rules().contains(rule)).map(AuditTexts::withoutEmpty).collect(Collectors.joining("; ")));
    }
}
