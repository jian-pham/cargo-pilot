package dev.cargopilot.common.rules.port;

import dev.cargopilot.common.rules.Rule;
import java.util.List;

/** Where the rules come from. The catalog module supplies them. It is asked at every save, so the answer comes from memory. */
public interface RuleSource {
    /** @param program whose record is saved. In their order, also those that do not count for a company */
    List<Rule> rulesOf(String program);
}
