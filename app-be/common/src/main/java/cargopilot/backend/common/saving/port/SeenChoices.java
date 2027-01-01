package cargopilot.backend.common.saving.port;

import java.util.Map;

/**
 * The choices by which the screen of the caller was drawn, by the name of the option. A save is refused when another one counts by now (ADR 0040): the user would see one thing, and
 * another would be saved. Empty for a caller without such a screen, which is not asked for them.
 */
public interface SeenChoices {
    Map<String, String> ofThisCall();
}
