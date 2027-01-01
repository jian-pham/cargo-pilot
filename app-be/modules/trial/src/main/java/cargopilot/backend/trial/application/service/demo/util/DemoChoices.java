package cargopilot.backend.trial.application.service.demo.util;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.logic.LogicOptions;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.trial.domain.model.DemoLogic;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** The choices that somebody tries on the screen for a new order. They win over those of the company, which RecordGate fills in. */
@Component
public class DemoChoices {
    private static final Set<String> OURS = DemoLogic.ALL.stream().map(LogicOption::name).collect(Collectors.toSet());
    /** What a screen alone does needs no order, and a number cannot be tried. */
    private static final Set<String> TRIED = DemoLogic.ALL.stream().filter(option -> !option.isScreenOnly() && !option.choices().isEmpty()).map(LogicOption::name).collect(Collectors.toSet());

    private final LogicOptions options;
    private final CompanyLogic logic;

    DemoChoices(LogicOptions options, CompanyLogic logic) {
        this.options = options;
        this.logic = logic;
    }

    /** @param tried by the caller, or null */
    public Map<String, String> of(Map<String, String> tried) {
        if (tried == null) {
            return Map.of();
        }
        var wrong = options.problemsOf(tried).stream().map(problem -> FieldError.of("tried", FieldError.INVALID)).toList();
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        return tried.entrySet().stream().filter(one -> TRIED.contains(one.getKey())).collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    public List<LogicOptionView> toTry(Locale locale) {
        String company = TenantContext.current();
        var screens = DemoLogic.ALL.getFirst().programs().stream().collect(Collectors.toMap(code -> code, code -> code));
        return options.show(logic.chosen(company), logic.countryOf(company), screens, locale).stream().filter(option -> OURS.contains(option.name())).toList();
    }
}
