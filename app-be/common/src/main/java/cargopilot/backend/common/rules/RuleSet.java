package cargopilot.backend.common.rules;

import java.util.List;

/** All rules of one program, in their order, as they are stored. {@code lastId} is the highest that any version had. */
public record RuleSet(int lastId, List<Rule> rules) {
    public static final RuleSet NONE = new RuleSet(0, List.of());

    public RuleSet {
        rules = rules == null ? List.of() : List.copyOf(rules);
    }
}
