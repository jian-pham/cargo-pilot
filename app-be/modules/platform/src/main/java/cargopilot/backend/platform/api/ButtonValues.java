package cargopilot.backend.platform.api;

import cargopilot.backend.common.rules.Condition;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * What a button calls and how it looks. Of one that the page brings only what differs is stored, and null then means "as the page has it".
 *
 * @param id unique on its screen, such as password-link
 * @param function one that the page declares, or {@link #OPEN_PROGRAM}
 * @param target the code of the program that OPEN_PROGRAM opens
 * @param icon a name such as key, or {@link #NOTHING}
 * @param group the id of a {@link ButtonGroup}, or empty for none
 * @param reason why it is grey while its conditions are not met
 */
public record ButtonValues(String id, String function, String target, String name, Map<String, String> names, String icon, ButtonStyle style, ButtonPlace place, String group,
        Boolean shown, List<Condition> conditions, ButtonOtherwise otherwise, String reason, Map<String, String> reasons) {
    /** The function that every page has. */
    public static final String OPEN_PROGRAM = "open-program";
    /** No icon, also where the page has one. */
    public static final String NOTHING = "none";

    /** With what is null taken from there. */
    public ButtonValues over(ButtonValues page) {
        return new ButtonValues(id, or(function, page.function), or(target, page.target), or(name, page.name), or(names, page.names), or(icon, page.icon), or(style, page.style),
                or(place, page.place), or(group, page.group), or(shown, page.shown), or(conditions, page.conditions), or(otherwise, page.otherwise), or(reason, page.reason),
                or(reasons, page.reasons));
    }

    /** With null for whatever is as it is there. */
    public ButtonValues unlike(ButtonValues page) {
        return new ButtonValues(id, differing(function, page.function), differing(target, page.target), differing(name, page.name), differing(names, page.names),
                differing(icon, page.icon), differing(style, page.style), differing(place, page.place), differing(group, page.group), differing(shown, page.shown),
                differing(conditions, page.conditions), differing(otherwise, page.otherwise), differing(reason, page.reason), differing(reasons, page.reasons));
    }

    /** With the usual value for whatever is null. */
    public ButtonValues complete() {
        return over(new ButtonValues(id, null, "", "", Map.of(), NOTHING, ButtonStyle.NORMAL, null, "", true, List.of(), ButtonOtherwise.HIDDEN, "", Map.of()));
    }

    public ButtonValues withTarget(String code) {
        return new ButtonValues(id, function, code, name, names, icon, style, place, group, shown, conditions, otherwise, reason, reasons);
    }

    private static <T> T or(T one, T other) {
        return one == null ? other : one;
    }

    private static <T> T differing(T one, T other) {
        return Objects.equals(one, other) ? null : one;
    }
}
