package cargopilot.backend.common.logic;

import cargopilot.backend.common.error.FieldError;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;

/** The logic options of all modules, in one order. */
@Component
public class LogicOptions {
    private final Map<String, LogicOption<?>> byName = new LinkedHashMap<>();
    private final MessageSource texts;

    LogicOptions(List<ModuleLogic> modules, MessageSource texts) {
        this.texts = texts;
        modules.stream().flatMap(module -> module.options().stream()).forEach(option -> {
            if (byName.put(option.name(), option) != null) {
                throw new IllegalStateException("two logic options are called " + option.name());
            }
        });
    }

    public List<LogicOption<?>> all() {
        return List.copyOf(byName.values());
    }

    /** Everything that is wrong with what was sent, at values.{name}. */
    public List<FieldError> problemsOf(Map<String, String> values) {
        return values.keySet().stream().sorted().filter(name -> tidy(name, values.get(name)) == null)
                .map(name -> FieldError.of("values." + name, FieldError.INVALID)).toList();
    }

    /** As it is stored. Only for what has no problem. */
    public Map<String, String> tidy(Map<String, String> values) {
        return values.keySet().stream().collect(Collectors.toMap(Function.identity(), name -> Objects.requireNonNull(tidy(name, values.get(name)))));
    }

    /** Chosen for another version of the application. Nobody can see or change them here, so they are kept as they are. */
    public Map<String, String> unknownIn(Map<String, String> stored) {
        return stored.entrySet().stream().filter(one -> !byName.containsKey(one.getKey())).collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    /**
     * The choice that counts for a company, of every option with named choices and of the numbers that are {@link LogicOption#shown}.
     *
     * @param chosen by the company
     * @param program only the options that reach it. Null for all
     */
    public Map<String, String> counting(Map<String, String> chosen, String country, String program) {
        return byName.values().stream().filter(option -> option.isTold() && (program == null || option.programs().contains(program)))
                .collect(Collectors.toMap(LogicOption::name, option -> chosen.getOrDefault(option.name(), initialOf(option, country))));
    }

    private static <T> String initialOf(LogicOption<T> option, String country) {
        return option.write(option.initialIn(country));
    }

    /** Null for an unknown name and for a value that it cannot have. */
    private String tidy(String name, String value) {
        var option = byName.get(name);
        return option == null || value == null ? null : option.tidy(value).orElse(null);
    }

    /**
     * @param chosen by the company
     * @param country of the company
     * @param programs the names to show, by code. An option that reaches none of these is left out
     */
    public List<LogicOptionView> show(Map<String, String> chosen, String country, Map<String, String> programs, Locale locale) {
        var views = new ArrayList<LogicOptionView>();
        for (var option : byName.values()) {
            var reached = option.programs().stream().sorted().map(programs::get).filter(Objects::nonNull).toList();
            if (!reached.isEmpty()) {
                views.add(view(option, chosen.get(option.name()), country, reached, locale));
            }
        }
        return views;
    }

    private <T> LogicOptionView view(LogicOption<T> option, String value, String country, List<String> programs, Locale locale) {
        var choices = option.choices().stream().map(choice -> new LogicOptionView.Choice(choice, text(option.name() + "." + choice, locale))).toList();
        return new LogicOptionView(option.name(), text(option.name(), locale), text(option.name() + ".help", locale), programs, choices,
                option.min() == null ? null : option.min().toPlainString(), option.max() == null ? null : option.max().toPlainString(),
                option.write(option.initialIn(country)), value);
    }

    private String text(String name, Locale locale) {
        return texts.getMessage("logic." + name, null, locale);
    }
}
