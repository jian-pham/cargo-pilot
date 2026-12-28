package dev.cargopilot.catalog.adapter.in.web;

import dev.cargopilot.catalog.application.dto.program.ProgramRulesResponse;
import dev.cargopilot.catalog.application.dto.program.RuleTrial;
import dev.cargopilot.catalog.application.dto.program.RuleTrialResponse;
import dev.cargopilot.catalog.application.dto.program.RuleVersionResponse;
import dev.cargopilot.catalog.application.dto.program.RulesChange;
import dev.cargopilot.catalog.application.port.in.ProgramRuleService;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/programs/{code}/rules")
class ProgramRuleController {
    private final ProgramRuleService rules;

    ProgramRuleController(ProgramRuleService rules) {
        this.rules = rules;
    }

    @GetMapping
    public Envelope<ProgramRulesResponse> rules(@PathVariable String code) {
        return Envelope.of(rules.rules(code));
    }

    @PutMapping
    public Envelope<ProgramRulesResponse> change(@PathVariable String code, @Valid @RequestBody RulesChange body) {
        return Envelope.of(rules.change(code, body));
    }

    @GetMapping("/{id}/versions")
    public Envelope<List<RuleVersionResponse>> versions(@PathVariable String code, @PathVariable int id) {
        return Envelope.of(rules.versions(code, id));
    }

    @PostMapping("/try")
    public Envelope<RuleTrialResponse> attempt(@PathVariable String code, @Valid @RequestBody RuleTrial body, RequestContext caller) {
        return Envelope.of(rules.attempt(code, body, caller.locale()));
    }
}
