package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.rules.Comparison;
import cargopilot.backend.common.rules.Condition;
import cargopilot.backend.platform.api.ButtonGroup;
import cargopilot.backend.platform.api.ButtonOtherwise;
import cargopilot.backend.platform.api.ButtonPlace;
import cargopilot.backend.platform.api.ButtonSettings;
import cargopilot.backend.platform.api.ButtonStyle;
import cargopilot.backend.platform.api.ButtonValues;
import cargopilot.backend.platform.api.PageDeclaration;
import cargopilot.backend.platform.api.ScreenButtons;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;

/** Made for one save: it remembers what the buttons before have, and everything that is wrong. */
class ButtonCheck {
    private static final Pattern ID = Pattern.compile("[a-z][a-z-]{0,29}");
    private static final Pattern ICON = Pattern.compile("[a-z][a-z-]{0,29}");
    private static final int MOST_LETTERS = 100;
    private static final int MOST_CONDITIONS = 10;

    private final ButtonRules.Allowed allowed;
    private final Languages languages;
    private final List<FieldError> wrong = new ArrayList<>();
    private final Set<String> groupIds = new HashSet<>();
    private final Set<String> ids = new HashSet<>();
    private final Set<ButtonPlace> mains = EnumSet.noneOf(ButtonPlace.class);
    private final Map<String, ButtonPlace> placeOfGroup = new HashMap<>();

    ButtonCheck(ButtonRules.Allowed allowed, Languages languages) {
        this.allowed = allowed;
        this.languages = languages;
    }

    /** Without the groups that no button is in. */
    ButtonSettings check(List<ButtonGroup> groups, List<ButtonValues> buttons) {
        var cleanGroups = new ArrayList<ButtonGroup>();
        for (int i = 0; i < groups.size(); i++) {
            cleanGroups.add(group("groups[" + i + "].", groups.get(i)));
        }
        var clean = new ArrayList<ButtonValues>();
        for (int i = 0; i < buttons.size(); i++) {
            clean.add(button("buttons[" + i + "].", buttons.get(i)));
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        cleanGroups.removeIf(group -> !placeOfGroup.containsKey(group.id()));
        return new ButtonSettings(cleanGroups, clean);
    }

    private ButtonGroup group(String field, ButtonGroup group) {
        if (group.id() == null || !ID.matcher(group.id()).matches() || !groupIds.add(group.id())) {
            refuse(field + "id", FieldError.INVALID);
        }
        return new ButtonGroup(group.id(), text(field + "name", group.name(), true), names(field, "names", group.names()), group.menu());
    }

    private ButtonValues button(String field, ButtonValues sent) {
        var standard = sent.id() == null ? null : allowed.brought().get(sent.id());
        var one = clean(field, standard == null ? sent.complete() : sent.over(standard));
        checkId(field, one);
        checkFunction(field, one, standard);
        if (one.style() == ButtonStyle.MAIN && one.shown() && one.place() != null && !mains.add(one.place())) {
            refuse(field + "style", FieldError.IN_USE);
        }
        if (!one.group().isEmpty() && (!groupIds.contains(one.group()) || !Objects.equals(placeOfGroup.computeIfAbsent(one.group(), id -> one.place()), one.place()))) {
            refuse(field + "group", FieldError.INVALID);
        }
        checkConditions(field, one);
        return standard == null ? one : one.unlike(standard);
    }

    private ButtonValues clean(String field, ButtonValues one) {
        String reason = text(field + "reason", one.reason(), one.otherwise() == ButtonOtherwise.GREY && !one.conditions().isEmpty());
        if (!ICON.matcher(one.icon()).matches()) {
            refuse(field + "icon", FieldError.INVALID);
        }
        return new ButtonValues(one.id(), one.function(), ButtonValues.OPEN_PROGRAM.equals(one.function()) ? one.target() : "", text(field + "name", one.name(), true),
                names(field, "names", one.names()), one.icon(), one.style(), one.place(), one.group(), one.shown(), one.conditions(), one.otherwise(), reason,
                names(field, "reasons", one.reasons()));
    }

    private void checkId(String field, ButtonValues one) {
        if (one.id() == null || !ID.matcher(one.id()).matches()) {
            refuse(field + "id", FieldError.INVALID);
        } else if (!ids.add(one.id()) || !allowed.brought().containsKey(one.id()) && allowed.taken().contains(one.id())) {
            refuse(field + "id", FieldError.IN_USE);
        }
    }

    private void checkFunction(String field, ButtonValues one, ButtonValues standard) {
        boolean opens = ButtonValues.OPEN_PROGRAM.equals(one.function());
        var function = allowed.page().function(one.function()).filter(found -> ScreenButtons.canCall(found, allowed.thing()));
        var before = allowed.had().get(one.id());
        boolean stays = before != null && Objects.equals(before.function(), one.function());
        if (!opens && function.isEmpty() && !stays || standard != null && !standard.function().equals(one.function())) {
            refuse(field + "function", FieldError.INVALID);
            return;
        }
        if (opens && !allowed.programs().contains(one.target()) && !(stays && before.target().equals(one.target()))) {
            refuse(field + "target", one.target().isEmpty() ? "NotBlank" : FieldError.INVALID);
        }
        var places = function.map(PageDeclaration.Function::places).orElse(allowed.page().places());
        if (one.place() == null || !places.contains(one.place()) && !(stays && one.place() == before.place())) {
            refuse(field + "place", FieldError.INVALID);
        }
    }

    /** Above a list there is no record to ask. */
    private void checkConditions(String field, ButtonValues one) {
        if (one.conditions().size() > MOST_CONDITIONS || one.place() == ButtonPlace.LIST && !one.conditions().isEmpty()) {
            refuse(field + "conditions", FieldError.INVALID);
            return;
        }
        for (int i = 0; i < one.conditions().size(); i++) {
            if (!isRight(one.conditions().get(i))) {
                refuse(field + "conditions[" + i + "]", FieldError.INVALID);
            }
        }
    }

    private boolean isRight(Condition condition) {
        var declared = allowed.page().fields().stream().filter(one -> one.name().equals(condition.field())).findFirst();
        return declared.isPresent() && condition.comparison() != Comparison.CHANGED && condition.fits(declared.get().values());
    }

    private String text(String field, String typed, boolean needed) {
        String clean = Objects.requireNonNullElse(TextCleaner.clean(typed), "");
        if (needed && clean.isEmpty()) {
            refuse(field, "NotBlank");
        } else if (clean.length() > MOST_LETTERS) {
            refuse(field, FieldError.INVALID);
        }
        return clean;
    }

    /** @param row with the dot at its end */
    private Map<String, String> names(String row, String field, Map<String, String> typed) {
        try {
            return Names.checked(field, Objects.requireNonNullElse(typed, Map.of()), Map.of(), languages);
        } catch (Problem refused) {
            wrong.addAll(refused.inRow(row.substring(0, row.length() - 1), field));
            return Map.of();
        }
    }

    private void refuse(String field, String code) {
        wrong.add(FieldError.of(field, code));
    }
}
