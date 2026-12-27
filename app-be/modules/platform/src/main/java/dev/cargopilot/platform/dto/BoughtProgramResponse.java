package dev.cargopilot.platform.dto;

import java.util.List;

/** A screen that the company can use. {@code controls} are all there are on it, whoever asks. */
public record BoughtProgramResponse(String code, String alias, String name, AreaResponse area, MenuEntryResponse group, List<ControlResponse> controls) {}
