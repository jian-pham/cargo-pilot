package dev.cargopilot.platform.dto;

import java.util.List;

public record ContextResponse(String tenant, String tenantName, String loginId, String displayName, OfficeResponse office,
        List<String> permissions, List<ProgramResponse> programs) {}
