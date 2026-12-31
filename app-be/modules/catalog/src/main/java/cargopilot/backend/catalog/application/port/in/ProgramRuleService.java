package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.program.ProgramRulesResponse;
import cargopilot.backend.catalog.application.dto.program.RuleTrial;
import cargopilot.backend.catalog.application.dto.program.RuleTrialResponse;
import cargopilot.backend.catalog.application.dto.program.RuleVersionResponse;
import cargopilot.backend.catalog.application.dto.program.RulesChange;
import java.util.List;
import java.util.Locale;

/** Logic that the system administrator adds to the save of a record (02-design/logic.md). */
public interface ProgramRuleService {
    ProgramRulesResponse rules(String program);

    ProgramRulesResponse change(String program, RulesChange body);

    /** The times when this rule changed, the latest first. */
    List<RuleVersionResponse> versions(String program, int rule);

    /** What the rule would do to these values, whether it is on or not. Reads and writes no record. */
    RuleTrialResponse attempt(String program, RuleTrial body, Locale locale);
}
