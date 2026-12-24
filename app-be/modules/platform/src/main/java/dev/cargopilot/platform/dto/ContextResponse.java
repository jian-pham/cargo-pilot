package dev.cargopilot.platform.dto;

import java.util.List;
import java.util.Map;

/** @param shortcuts the keys this user chose, by the name of the action. Only what differs from the product */
public record ContextResponse(String tenant, String tenantName, String loginId, String displayName, OfficeResponse office,
        List<String> permissions, List<ProgramResponse> programs, Map<String, String> shortcuts) {}
