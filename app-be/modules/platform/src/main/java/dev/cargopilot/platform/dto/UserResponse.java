package dev.cargopilot.platform.dto;

import java.util.List;

public record UserResponse(long id, String loginId, String displayName, String email, OfficeResponse office, List<RoleName> roles, String language,
        boolean active, int version) {}
