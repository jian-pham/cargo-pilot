package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.platform.api.ButtonCondition;
import dev.cargopilot.platform.api.ButtonGroup;
import dev.cargopilot.platform.api.ButtonOtherwise;
import dev.cargopilot.platform.api.ButtonPlace;
import dev.cargopilot.platform.api.ButtonSettings;
import dev.cargopilot.platform.api.ButtonStyle;
import dev.cargopilot.platform.api.ButtonValues;
import dev.cargopilot.platform.api.PageDeclaration;
import dev.cargopilot.platform.api.ScreenButtons;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/** What buttons of a program may be. A setting never opens a call that the page did not declare for this program. */
@Component
class ButtonRules {
    private static final Pattern ID = Pattern.compile("[a-z][a-z-]{0,29}");
    private static final Pattern ICON = Pattern.compile("[a-z][a-z-]{0,29}");
    private static final int MOST_LETTERS = 100;
    private static final int MOST_CONDITIONS = 10;

    private final Languages languages;

    ButtonRules(Languages languages) {
        this.languages = languages;
    }

    /**
     * What a program can have.
     *
     * @param thing the word that its codes begin with, or null when it has none
     * @param brought the buttons of its page, by id
     * @param had as they were until now, by id. One whose function is gone may stay as it is
     * @param taken ids that are the codes of plain rights
     * @param programs every code that can be opened
     */
    record Allowed(String thing, PageDeclaration page, Map<String, ButtonValues> brought, Map<String, ButtonValues> had, Set<String> taken, Set<String> programs) {}

    /** What is stored: clean, and of a button of the page only what differs. Names every field that is wrong at once. */
    ButtonSettings checked(List<ButtonGroup> groups, List<ButtonValues> buttons, Allowed allowed) {
        var wrong = new ArrayList<FieldError>();
        if (allowed.thing() == null && !buttons.isEmpty()) {
            throw Problem.field("buttons", FieldError.INVALID);
        }
        var cleanGroups = new ArrayList<ButtonGroup>();
        var groupIds = new HashSet<String>();
        for (int i = 0; i < groups.size(); i++) {
            var group = groups.get(i);
            String field = "groups[" + i + "].";
            if (group.id() == null || !ID.matcher(group.id()).matches() || !groupIds.add(group.id())) {
                wrong.add(FieldError.of(field + "id", FieldError.INVALID));
            }
            cleanGroups.add(new ButtonGroup(group.id(), text(field + "name", group.name(), true, wrong), names(field, "names", group.names(), wrong), group.menu()));
        }
        var clean = new ArrayList<ButtonValues>();
        var ids = new HashSet<String>();
        var mains = EnumSet.noneOf(ButtonPlace.class);
        var placeOfGroup = new HashMap<String, ButtonPlace>();
        for (int i = 0; i < buttons.size(); i++) {
            String field = "buttons[" + i + "].";
            var sent = buttons.get(i);
            var standard = sent.id() == null ? null : allowed.brought().get(sent.id());
            var one = clean(field, standard == null ? sent.complete() : sent.over(standard), wrong);
            checkId(field, one, ids, allowed, wrong);
            checkFunction(field, one, standard, allowed, wrong);
            if (one.style() == ButtonStyle.MAIN && one.shown() && one.place() != null && !mains.add(one.place())) {
                wrong.add(FieldError.of(field + "style", FieldError.IN_USE));
            }
            if (!one.group().isEmpty() && (!groupIds.contains(one.group()) || !Objects.equals(placeOfGroup.computeIfAbsent(one.group(), id -> one.place()), one.place()))) {
                wrong.add(FieldError.of(field + "group", FieldError.INVALID));
            }
            checkConditions(field, one, allowed.page(), wrong);
            clean.add(standard == null ? one : one.unlike(standard));
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        cleanGroups.removeIf(group -> !placeOfGroup.containsKey(group.id()));
        // Nothing to store while all is as the page brings it.
        boolean asBrought = cleanGroups.isEmpty() && List.copyOf(allowed.brought().keySet()).equals(clean.stream().map(ButtonValues::id).toList())
                && clean.stream().allMatch(one -> one.equals(one.unlike(one.over(allowed.brought().get(one.id())))));
        return asBrought ? ButtonSettings.NONE : new ButtonSettings(cleanGroups, clean);
    }

    private ButtonValues clean(String field, ButtonValues one, List<FieldError> wrong) {
        String reason = text(field + "reason", one.reason(), one.otherwise() == ButtonOtherwise.GREY && !one.conditions().isEmpty(), wrong);
        if (!ICON.matcher(one.icon()).matches()) {
            wrong.add(FieldError.of(field + "icon", FieldError.INVALID));
        }
        return new ButtonValues(one.id(), one.function(), ButtonValues.OPEN_PROGRAM.equals(one.function()) ? one.target() : "", text(field + "name", one.name(), true, wrong),
                names(field, "names", one.names(), wrong), one.icon(), one.style(), one.place(), one.group(), one.shown(), one.conditions(), one.otherwise(), reason,
                names(field, "reasons", one.reasons(), wrong));
    }

    private static void checkId(String field, ButtonValues one, Set<String> ids, Allowed allowed, List<FieldError> wrong) {
        if (one.id() == null || !ID.matcher(one.id()).matches()) {
            wrong.add(FieldError.of(field + "id", FieldError.INVALID));
        } else if (!ids.add(one.id()) || !allowed.brought().containsKey(one.id()) && allowed.taken().contains(one.id())) {
            wrong.add(FieldError.of(field + "id", FieldError.IN_USE));
        }
    }

    private static void checkFunction(String field, ButtonValues one, ButtonValues standard, Allowed allowed, List<FieldError> wrong) {
        boolean opens = ButtonValues.OPEN_PROGRAM.equals(one.function());
        var function = allowed.page().function(one.function()).filter(found -> ScreenButtons.canCall(found, allowed.thing()));
        var before = allowed.had().get(one.id());
        boolean stays = before != null && Objects.equals(before.function(), one.function());
        if (!opens && function.isEmpty() && !stays || standard != null && !standard.function().equals(one.function())) {
            wrong.add(FieldError.of(field + "function", FieldError.INVALID));
            return;
        }
        if (opens && !allowed.programs().contains(one.target()) && !(stays && before.target().equals(one.target()))) {
            wrong.add(FieldError.of(field + "target", one.target().isEmpty() ? "NotBlank" : FieldError.INVALID));
        }
        var places = function.map(PageDeclaration.Function::places).orElse(allowed.page().places());
        if (one.place() == null || !places.contains(one.place()) && !(stays && one.place() == before.place())) {
            wrong.add(FieldError.of(field + "place", FieldError.INVALID));
        }
    }

    /** Above a list there is no record to ask. */
    private static void checkConditions(String field, ButtonValues one, PageDeclaration page, List<FieldError> wrong) {
        if (one.conditions().size() > MOST_CONDITIONS || one.place() == ButtonPlace.LIST && !one.conditions().isEmpty()) {
            wrong.add(FieldError.of(field + "conditions", FieldError.INVALID));
            return;
        }
        for (int i = 0; i < one.conditions().size(); i++) {
            if (!isRight(one.conditions().get(i), page)) {
                wrong.add(FieldError.of(field + "conditions[" + i + "]", FieldError.INVALID));
            }
        }
    }

    private static boolean isRight(ButtonCondition condition, PageDeclaration page) {
        var declared = page.fields().stream().filter(one -> one.name().equals(condition.field())).findFirst();
        return declared.isPresent() && condition.comparison() != null && condition.comparison().takes(condition.values().size())
                && condition.values().stream().allMatch(value -> !value.isBlank() && value.length() <= MOST_LETTERS)
                && (declared.get().values().isEmpty() || declared.get().values().containsAll(condition.values()));
    }

    private static String text(String field, String typed, boolean needed, List<FieldError> wrong) {
        String clean = Objects.requireNonNullElse(TextCleaner.clean(typed), "");
        if (needed && clean.isEmpty()) {
            wrong.add(FieldError.of(field, "NotBlank"));
        } else if (clean.length() > MOST_LETTERS) {
            wrong.add(FieldError.of(field, FieldError.INVALID));
        }
        return clean;
    }

    /** @param row with the dot at its end */
    private Map<String, String> names(String row, String field, Map<String, String> typed, List<FieldError> wrong) {
        try {
            return Names.checked(field, Objects.requireNonNullElse(typed, Map.of()), Map.of(), languages);
        } catch (Problem refused) {
            wrong.addAll(refused.inRow(row.substring(0, row.length() - 1), field));
            return Map.of();
        }
    }
}
