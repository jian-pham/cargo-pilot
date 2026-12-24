package dev.cargopilot.platform.dto;

import java.util.List;

/**
 * @param controls what this user may do on the screen
 * @param hidden it is left out of the menu. That is no right: its address still opens
 */
public record ProgramResponse(String code, String path, String name, AreaResponse area, MenuEntryResponse group, List<ControlResponse> controls,
        boolean hidden) {}
