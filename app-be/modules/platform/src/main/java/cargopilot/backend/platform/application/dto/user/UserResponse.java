package cargopilot.backend.platform.application.dto.user;

import cargopilot.backend.platform.application.dto.office.OfficeResponse;
import cargopilot.backend.platform.application.dto.role.RoleName;
import java.util.List;

public record UserResponse(long id, String loginId, String displayName, String email, OfficeResponse office, List<RoleName> roles, String language,
        boolean active, int version) {}
