package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.platform.api.ButtonGroup;
import cargopilot.backend.platform.api.ButtonSettings;
import cargopilot.backend.platform.api.ButtonValues;
import cargopilot.backend.platform.api.PageDeclaration;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

/** What buttons of a program may be. A setting never opens a call that the page did not declare for this program. */
@Component
class ButtonRules {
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
        if (allowed.thing() == null && !buttons.isEmpty()) {
            throw Problem.field("buttons", FieldError.INVALID);
        }
        var checked = new ButtonCheck(allowed, languages).check(groups, buttons);
        return isAsBrought(checked, allowed.brought()) ? ButtonSettings.NONE : checked;
    }

    /** Nothing to store while all is as the page brings it. */
    private static boolean isAsBrought(ButtonSettings checked, Map<String, ButtonValues> brought) {
        return checked.groups().isEmpty() && List.copyOf(brought.keySet()).equals(checked.buttons().stream().map(ButtonValues::id).toList())
                && checked.buttons().stream().allMatch(one -> one.equals(one.unlike(one.over(brought.get(one.id())))));
    }
}
