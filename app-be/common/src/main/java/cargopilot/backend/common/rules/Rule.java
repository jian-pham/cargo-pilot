package cargopilot.backend.common.rules;

import cargopilot.backend.common.error.FieldError;
import java.util.List;
import java.util.Map;

/**
 * Logic that the system administrator adds to a save (app-document/02-design/logic.md).
 *
 * @param id never used twice in a program. Null for one that is not saved yet
 * @param name for the administrators only
 * @param companies codes of those it counts for, or null for all
 * @param conditions all must be met
 * @param field that is filled in, or where the message stands
 * @param value to fill in, or null
 * @param message what users read, or null when it fills in
 */
public record Rule(Integer id, String name, RuleState state, List<String> companies, List<Condition> conditions, RuleAction action, String field, String value,
        String message, Map<String, String> messages) {
    public Rule {
        companies = companies == null ? null : List.copyOf(companies);
        conditions = conditions == null ? List.of() : List.copyOf(conditions);
        messages = messages == null ? Map.of() : Map.copyOf(messages);
    }

    public boolean countsFor(String company) {
        return state == RuleState.ON && (companies == null || companies.contains(company));
    }

    /** Whether the running version has every field that it names. One that it lacks makes the rule do nothing. */
    public boolean isKnownTo(RecordFields<?> fields) {
        return fields.find(field).filter(one -> action != RuleAction.FILL || one.canBeFilled()).isPresent()
                && conditions.stream().allMatch(condition -> fields.find(condition.field()).isPresent());
    }

    /**
     * Whether it does something to this record.
     *
     * @param before the fields as they are stored, or null for a new record
     */
    public boolean isMet(Map<String, String> before, Map<String, String> now) {
        return conditions.stream().allMatch(condition -> condition.isMet(before, now)) && (action != RuleAction.FILL || now.getOrDefault(field, "").isEmpty());
    }

    public FieldError refusal() {
        return FieldError.said(field, "rule:" + id, message, messages);
    }
}
