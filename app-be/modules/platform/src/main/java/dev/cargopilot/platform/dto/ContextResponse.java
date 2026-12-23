package dev.cargopilot.platform.dto;

import java.util.List;

public record ContextResponse(String tenant, String loginId, String displayName, List<String> permissions, List<ProgramResponse> programs) {}
