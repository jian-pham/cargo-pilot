package dev.cargopilot.platform.dto;

import java.util.List;

/**
 * @param page which page of the frontend it opens, or null. The frontend answers "not found" for one that it does not have
 * @param url what the address shows instead of the code, or null
 * @param icon the name that an administrator chose, or null
 * @param controls what this user may do on the screen
 * @param hidden it is left out of the menu. That is no right: its address still opens
 */
public record ProgramResponse(String code, String page, String url, String name, String icon, AreaResponse area, MenuEntryResponse group, List<ControlResponse> controls,
        boolean hidden) {}
