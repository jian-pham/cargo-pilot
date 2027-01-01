package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * What is set for a record outside the source. Nothing for one without {@link SaveSteps#fields}.
 *
 * @param rules that count for this company, and whose fields this version has
 * @param required by the company
 * @param lists the choice list of each field that takes a choice
 */
public record Demands(List<Rule> rules, Set<String> required, Map<String, String> lists) {
    public static final Demands NONE = new Demands(List.of(), Set.of(), Map.of());

    /**
     * What counts for an action: only what the action itself brings about, and nothing is filled in ({@link RecordAction}).
     *
     * @param before the fields as they were
     */
    public Demands broughtAbout(Map<String, String> before) {
        return new Demands(rules.stream().filter(rule -> rule.action() != RuleAction.FILL && !rule.isMet(before, before)).toList(),
                required.stream().filter(field -> !before.getOrDefault(field, "").isBlank()).collect(Collectors.toSet()), lists);
    }

    Stream<Rule> rules(RuleAction action) {
        return rules.stream().filter(rule -> rule.action() == action);
    }
}
