package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.logic.LogicOptions;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.trial.domain.model.DemoLogic;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Which choices a new order keeps: those of the company, or those that somebody tries on the screen. */
@Component
class DemoChoices {
    private static final Set<String> OURS = DemoLogic.ALL.stream().map(LogicOption::name).collect(Collectors.toSet());
    /** What a screen alone does is nothing that an order was made with, and a number is asked of the company at each save. */
    private static final Set<String> KEPT = DemoLogic.ALL.stream().filter(option -> !option.isScreenOnly() && !option.choices().isEmpty()).map(LogicOption::name).collect(Collectors.toSet());

    private final LogicOptions options;
    private final CompanyLogic logic;

    DemoChoices(LogicOptions options, CompanyLogic logic) {
        this.options = options;
        this.logic = logic;
    }

    Map<String, String> of(Map<String, String> tried) {
        String company = TenantContext.current();
        var choices = new HashMap<>(options.counting(logic.chosen(company), logic.countryOf(company)));
        choices.keySet().retainAll(KEPT);
        if (tried != null) {
            var wrong = options.problemsOf(tried).stream().map(problem -> FieldError.of("tried", FieldError.INVALID)).toList();
            if (!wrong.isEmpty()) {
                throw Problem.fields(wrong);
            }
            tried.entrySet().stream().filter(one -> KEPT.contains(one.getKey())).forEach(one -> choices.put(one.getKey(), one.getValue()));
        }
        return choices;
    }

    List<LogicOptionView> toTry(Locale locale) {
        String company = TenantContext.current();
        var screens = DemoLogic.ALL.getFirst().programs().stream().collect(Collectors.toMap(code -> code, code -> code));
        return options.show(logic.chosen(company), logic.countryOf(company), screens, locale).stream().filter(option -> OURS.contains(option.name())).toList();
    }
}
