package cargopilot.backend.platform.api;

import java.util.List;

/** What the system administrator set for the buttons of one program, in their order. */
public record ButtonSettings(List<ButtonGroup> groups, List<ButtonValues> buttons) {
    public static final ButtonSettings NONE = new ButtonSettings(List.of(), List.of());

    public ButtonSettings {
        groups = groups == null ? List.of() : List.copyOf(groups);
        buttons = buttons == null ? List.of() : List.copyOf(buttons);
    }
}
