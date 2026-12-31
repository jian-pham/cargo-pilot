package cargopilot.backend.platform.application.dto.menu;

import cargopilot.backend.platform.application.dto.role.ControlResponse;
import java.util.List;

/**
 * @param alias the code that the system administrator gave it, shown instead of its own, or null. The frontend finds the page by it
 * @param url what the address shows instead of the code, or null
 * @param icon the name that an administrator chose, or null
 * @param controls what this user may do on the screen
 * @param buttons those of the screen that this user has, in their order
 * @param hidden it is left out of the menu. That is no right: its address still opens
 */
public record ProgramResponse(String code, String alias, String url, String name, String icon, AreaResponse area, MenuEntryResponse group, List<ControlResponse> controls,
        List<ScreenButtonResponse> buttons, boolean hidden) {}
