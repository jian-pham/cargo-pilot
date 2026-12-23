package dev.cargopilot.platform.dto;

import java.util.List;

/** @param controls what this user may do on the screen */
public record ProgramResponse(String code, String path, String name, MenuEntryResponse area, MenuEntryResponse group, List<ControlResponse> controls) {}
