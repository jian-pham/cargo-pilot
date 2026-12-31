package cargopilot.backend.platform.application.dto.menu;

import cargopilot.backend.platform.application.dto.role.ControlResponse;
import java.util.List;

/** A screen that the company can use. {@code controls} are all there are on it, whoever asks. */
public record BoughtProgramResponse(String code, String alias, String name, AreaResponse area, MenuEntryResponse group, List<ControlResponse> controls) {}
