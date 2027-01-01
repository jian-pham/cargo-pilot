package cargopilot.backend.trial.application.service.demo.util;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.logic.LogicOptions;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** The choices that somebody tries on the screens of a demo for a new record. They win over those of the company, which RecordGate fills in. */
@Component
public class DemoChoices {
    private final LogicOptions options;
    private final CompanyLogic logic;

    DemoChoices(LogicOptions options, CompanyLogic logic) {
        this.options = options;
        this.logic = logic;
    }

    /**
     * @param ours the options of the demo. Any other is left out
     * @param tried by the caller, or null
     */
    public Map<String, String> of(List<LogicOption<?>> ours, Map<String, String> tried) {
        if (tried == null) {
            return Map.of();
        }
        var wrong = options.problemsOf(tried).stream().map(problem -> FieldError.of("tried", FieldError.INVALID)).toList();
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        // What a screen alone does needs no record, and a number cannot be tried.
        var counting = namesOf(ours.stream().filter(option -> !option.isScreenOnly() && !option.choices().isEmpty()));
        return tried.entrySet().stream().filter(one -> counting.contains(one.getKey())).collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    public List<LogicOptionView> toTry(List<LogicOption<?>> ours, Locale locale) {
        String company = TenantContext.current();
        var names = namesOf(ours.stream());
        var screens = ours.getFirst().programs().stream().collect(Collectors.toMap(code -> code, code -> code));
        return options.show(logic.chosen(company), logic.countryOf(company), screens, locale).stream().filter(option -> names.contains(option.name())).toList();
    }

    private static Set<String> namesOf(Stream<LogicOption<?>> options) {
        return options.map(LogicOption::name).collect(Collectors.toSet());
    }
}
