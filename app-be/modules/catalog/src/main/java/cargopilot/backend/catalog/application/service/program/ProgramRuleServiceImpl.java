package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.catalog.application.dto.program.ProgramRulesResponse;
import cargopilot.backend.catalog.application.dto.program.RuleTrial;
import cargopilot.backend.catalog.application.dto.program.RuleTrialResponse;
import cargopilot.backend.catalog.application.dto.program.RuleVersionResponse;
import cargopilot.backend.catalog.application.dto.program.RulesChange;
import cargopilot.backend.catalog.application.port.in.ProgramRuleService;
import cargopilot.backend.catalog.application.port.out.ProgramRulesStore;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramRules;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleSet;
import cargopilot.backend.common.saving.RuledRecords;
import cargopilot.backend.common.time.TimeMapper;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class ProgramRuleServiceImpl implements ProgramRuleService {
    private final SoldProgramStore programs;
    private final ProgramRulesStore versions;
    private final TenantStore tenants;
    private final RuledRecords records;
    private final RuleChecks checks;
    private final RuleTrials trials;
    private final CatalogReload reload;
    private final AuditTrail audit;

    ProgramRuleServiceImpl(SoldProgramStore programs, ProgramRulesStore versions, TenantStore tenants, RuledRecords records, RuleChecks checks, RuleTrials trials,
            CatalogReload reload, AuditTrail audit) {
        this.programs = programs;
        this.versions = versions;
        this.tenants = tenants;
        this.records = records;
        this.checks = checks;
        this.trials = trials;
        this.reload = reload;
        this.audit = audit;
    }

    @Override
    public ProgramRulesResponse rules(String code) {
        var program = existing(code);
        return answer(program, versions.findFirstByProgramIdOrderByNumberDesc(program.getId()).orElse(null));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public ProgramRulesResponse change(String code, RulesChange body) {
        // Two administrators who save at once would both make the next number.
        var program = programs.findForUpdate(code).orElseThrow(() -> Problem.notFound("program", code));
        var latest = versions.findFirstByProgramIdOrderByNumberDesc(program.getId()).orElse(null);
        int number = latest == null ? 0 : latest.getNumber();
        Problem.checkVersion(body.number(), number);
        var had = latest == null ? RuleSet.NONE : latest.getRules();
        var now = checks.checked(body.rules(), had, fieldsOf(code), tenants.findAll().stream().map(Tenant::getCode).collect(Collectors.toSet()));
        if (now.equals(had)) {
            return answer(program, latest);
        }
        var saved = versions.saveAndFlush(new ProgramRules(program.getId(), number + 1, now));
        audit.add(AuditAction.CHANGE_RULES, null, RuleFacts.of(code, had, now), RuleFacts.of(code, now, had));
        reload.loadAfterCommit();
        return answer(program, saved);
    }

    @Override
    public List<RuleVersionResponse> versions(String code, int id) {
        var changes = new ArrayList<RuleVersionResponse>();
        Rule before = null;
        for (var version : versions.findByProgramIdOrderByNumber(existing(code).getId())) {
            var rule = version.getRules().rules().stream().filter(one -> one.id() == id).findFirst().orElse(null);
            if (!Objects.equals(rule, before)) {
                changes.addFirst(new RuleVersionResponse(version.getNumber(), TimeMapper.toUserTime(version.getCreatedAt()), version.getCreatedBy(), rule));
            }
            before = rule;
        }
        return changes;
    }

    @Override
    public RuleTrialResponse attempt(String code, RuleTrial body, Locale locale) {
        existing(code);
        return trials.attempt(body, fieldsOf(code), locale);
    }

    private ProgramRulesResponse answer(Program program, ProgramRules latest) {
        var fields = fieldsOf(program.getCode());
        // A program can show the page of another one, and then saves the record of that one.
        String setAt = fields.program() == null ? records.of(program.getShownCode()).map(RecordFields::program).orElse(null) : null;
        return new ProgramRulesResponse(program.getCode(), latest == null ? 0 : latest.getNumber(), setAt,
                fields.all().stream().map(field -> new ProgramRulesResponse.Field(field.name(), field.values(), field.canBeFilled())).toList(),
                latest == null ? List.of() : latest.getRules().rules().stream().map(rule -> new ProgramRulesResponse.SetRule(!rule.isKnownTo(fields), rule)).toList());
    }

    private RecordFields<?> fieldsOf(String code) {
        Optional<RecordFields<?>> found = records.of(code);
        return found.isPresent() ? found.get() : RecordFields.none();
    }

    private Program existing(String code) {
        return programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
    }
}
