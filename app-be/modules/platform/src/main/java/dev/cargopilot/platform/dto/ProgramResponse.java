package dev.cargopilot.platform.dto;

import java.util.List;

/**
 * @param icon the name that an administrator chose, or null
 * @param controls what this user may do on the screen
 * @param hidden it is left out of the menu. That is no right: its address still opens
 */
public record ProgramResponse(String code, String path, String name, String icon, AreaResponse area, MenuEntryResponse group, List<ControlResponse> controls,
        boolean hidden) {}
