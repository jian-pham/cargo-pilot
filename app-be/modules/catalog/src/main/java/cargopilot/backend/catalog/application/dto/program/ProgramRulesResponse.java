package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.common.rules.Rule;
import java.util.List;

/**
 * The rules of a program, and what its record offers for them.
 *
 * @param number of the version, 0 while there never was a rule
 * @param setAt the program where the rules of its page are set, when that is another one, or null
 * @param fields none when this version has no such record
 */
public record ProgramRulesResponse(String code, int number, String setAt, List<Field> fields, List<SetRule> rules) {
    /**
     * @param values the only ones it can have, or empty when it is a free text
     * @param fill whether a rule can put a value into it
     */
    public record Field(String name, List<String> values, boolean fill) {}

    /** @param missing it names a field that is not in the running version, and does nothing */
    public record SetRule(boolean missing, Rule rule) {}
}
