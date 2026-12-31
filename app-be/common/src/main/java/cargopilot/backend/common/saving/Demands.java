package cargopilot.backend.common.saving;

import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

/**
 * What is set for a record outside the source. Nothing for one without {@link SaveSteps#fields}.
 *
 * @param rules that count for this company, and whose fields this version has
 * @param required by the company
 * @param lists the choice list of each field that takes a choice
 */
record Demands(List<Rule> rules, Set<String> required, Map<String, String> lists) {
    static final Demands NONE = new Demands(List.of(), Set.of(), Map.of());

    Stream<Rule> rules(RuleAction action) {
        return rules.stream().filter(rule -> rule.action() == action);
    }
}
