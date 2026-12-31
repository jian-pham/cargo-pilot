package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.RuleAction;
import cargopilot.backend.common.rules.RuleSet;
import jakarta.validation.Validator;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** What the rules of a program may be. */
@Component
class RuleChecks {
    private static final int MOST_CONDITIONS = 10;
    private static final int MOST_LETTERS_OF_NAME = 100;
    private static final int MOST_LETTERS_OF_MESSAGE = 200;
    private static final String NOT_BLANK = "NotBlank";
    private static final String NOT_EMPTY = "NotEmpty";

    private final Languages languages;
    private final Validator validator;

    RuleChecks(Languages languages, Validator validator) {
        this.languages = languages;
        this.validator = validator;
    }

    /** What is stored: clean, and each with an id. Names every field that is wrong at once. */
    RuleSet checked(List<Rule> sent, RuleSet had, RecordFields<?> fields, Set<String> companies) {
        var wrong = new ArrayList<FieldError>();
        var before = had.rules().stream().collect(Collectors.toMap(Rule::id, Function.identity()));
        var ids = new HashSet<Integer>();
        int lastId = had.lastId();
        var clean = new ArrayList<Rule>();
        for (int i = 0; i < sent.size(); i++) {
            String row = "rules[" + i + "]";
            var rule = sent.get(i);
            if (rule.id() != null && (!before.containsKey(rule.id()) || !ids.add(rule.id()))) {
                wrong.add(FieldError.of(row + ".id", FieldError.INVALID));
            }
            Integer id = rule.id() == null ? Integer.valueOf(++lastId) : rule.id();
            clean.add(checked(row, rule, id, before.get(rule.id()), fields, companies, wrong));
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        return new RuleSet(lastId, clean);
    }

    /** @param had as it is stored, or null. One whose field is gone may stay as it is, and be turned off */
    private Rule checked(String row, Rule rule, Integer id, Rule had, RecordFields<?> fields, Set<String> companies, List<FieldError> wrong) {
        String name = text(row + ".name", rule.name(), MOST_LETTERS_OF_NAME, wrong);
        if (rule.state() == null) {
            wrong.add(FieldError.of(row + ".state", FieldError.MISSING));
        }
        var ofCompanies = companies(row, rule, had, companies, wrong);
        boolean stays = had != null && had.action() == rule.action() && had.field().equals(rule.field()) && had.conditions().equals(rule.conditions());
        if (!stays) {
            checkConditions(row, rule, fields, wrong);
        }
        if (rule.action() == null) {
            wrong.add(FieldError.of(row + ".action", FieldError.MISSING));
            return rule;
        }
        if (rule.action() == RuleAction.FILL) {
            String value = TextCleaner.clean(rule.value());
            if (!(stays && value != null && value.equals(had.value()))) {
                checkValue(row, rule.field(), value, fields, wrong);
            }
            return new Rule(id, name, rule.state(), ofCompanies, rule.conditions(), rule.action(), rule.field(), value, null, null);
        }
        if (!stays && fields.find(rule.field()).isEmpty()) {
            wrong.add(FieldError.of(row + ".field", FieldError.INVALID));
        }
        return new Rule(id, name, rule.state(), ofCompanies, rule.conditions(), rule.action(), rule.field(), null,
                text(row + ".message", rule.message(), MOST_LETTERS_OF_MESSAGE, wrong), messages(row, rule.messages(), wrong));
    }

    /** In one order, or null for all. One that the stored rule names may stay, also when the company is gone. */
    private static List<String> companies(String row, Rule rule, Rule had, Set<String> companies, List<FieldError> wrong) {
        if (rule.companies() == null) {
            return null;
        }
        var known = had == null || had.companies() == null ? List.<String>of() : had.companies();
        if (rule.companies().isEmpty()) {
            wrong.add(FieldError.of(row + ".companies", NOT_EMPTY));
        } else if (!rule.companies().stream().allMatch(code -> companies.contains(code) || known.contains(code))) {
            wrong.add(FieldError.of(row + ".companies", FieldError.INVALID));
        }
        return rule.companies().stream().distinct().sorted().toList();
    }

    /** One that refuses or warns without a condition would stop every save. */
    void checkConditions(String row, Rule rule, RecordFields<?> fields, List<FieldError> wrong) {
        int count = rule.conditions().size();
        if (count == 0 && rule.action() != RuleAction.FILL) {
            wrong.add(FieldError.of(row + ".conditions", NOT_EMPTY));
        } else if (count > MOST_CONDITIONS) {
            wrong.add(FieldError.of(row + ".conditions", FieldError.INVALID));
        }
        for (int i = 0; i < count; i++) {
            var condition = rule.conditions().get(i);
            if (fields.find(condition.field()).filter(field -> condition.fits(field.values())).isEmpty()) {
                wrong.add(FieldError.of(row + ".conditions[" + i + "]", FieldError.INVALID));
            }
        }
    }

    /** What the request would refuse when a user typed it cannot be filled in either. */
    void checkValue(String row, String name, String value, RecordFields<?> fields, List<FieldError> wrong) {
        if (fields.find(name).filter(RecordFields.Field::canBeFilled).isEmpty()) {
            wrong.add(FieldError.of(row + ".field", FieldError.INVALID));
        } else if (value == null) {
            wrong.add(FieldError.of(row + ".value", NOT_BLANK));
        } else if (!validator.validateValue(fields.request(), name, value).isEmpty()) {
            wrong.add(FieldError.of(row + ".value", FieldError.INVALID));
        }
    }

    private static String text(String field, String typed, int most, List<FieldError> wrong) {
        String clean = TextCleaner.clean(typed);
        if (clean == null) {
            wrong.add(FieldError.of(field, NOT_BLANK));
        } else if (clean.length() > most) {
            wrong.add(FieldError.of(field, "Size", most, 0));
        }
        return clean;
    }

    private Map<String, String> messages(String row, Map<String, String> typed, List<FieldError> wrong) {
        try {
            return Names.checked("messages", typed, Map.of(), languages, MOST_LETTERS_OF_MESSAGE);
        } catch (Problem refused) {
            wrong.addAll(refused.inRow(row, "messages"));
            return Map.of();
        }
    }
}
