package dev.cargopilot.platform.application.dto.menu;

import dev.cargopilot.common.rules.Condition;
import dev.cargopilot.platform.api.ButtonOtherwise;
import dev.cargopilot.platform.api.ButtonPlace;
import dev.cargopilot.platform.api.ButtonStyle;
import java.util.List;

/**
 * A button that this user has on a screen, with its texts in their language.
 *
 * @param target the code of the program that it opens, or empty
 * @param reason why it is grey while its conditions are not met
 */
public record ScreenButtonResponse(String id, String function, String target, String name, String icon, ButtonStyle style, ButtonPlace place, Group group,
        List<Condition> conditions, ButtonOtherwise otherwise, String reason) {
    /** @param menu its buttons open from one button */
    public record Group(String id, String name, boolean menu) {}
}
