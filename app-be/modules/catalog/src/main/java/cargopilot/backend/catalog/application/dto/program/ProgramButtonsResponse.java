package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.platform.api.ButtonGroup;
import cargopilot.backend.platform.api.ButtonPlace;
import cargopilot.backend.platform.api.ButtonValues;
import cargopilot.backend.platform.api.PageDeclaration;
import java.util.List;

/**
 * The buttons of a program, and what its page offers for them.
 *
 * @param controls the plain rights, such as opening the screen
 * @param places where its page draws buttons. None when this version has no such page
 * @param functions those that this program may call
 */
public record ProgramButtonsResponse(String code, int version, List<ButtonResponse> controls, List<ButtonPlace> places, List<PageDeclaration.Field> fields, List<Callable> functions,
        List<ButtonGroup> groups, List<SetButton> buttons) {
    public record Callable(String name, List<ButtonPlace> places) {}

    /**
     * @param code what roles are given
     * @param missing its function is not in the running version
     * @param standard as the page brings it, or null for one that was added
     */
    public record SetButton(String code, boolean missing, ButtonValues values, ButtonValues standard) {}
}
