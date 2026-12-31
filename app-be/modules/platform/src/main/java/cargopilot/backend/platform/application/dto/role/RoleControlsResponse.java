package cargopilot.backend.platform.application.dto.role;

import java.util.List;

/** The table of screens and controls of one role. What the company has not bought is not in it. */
public record RoleControlsResponse(RoleResponse role, List<RoleControlResponse> controls) {}
