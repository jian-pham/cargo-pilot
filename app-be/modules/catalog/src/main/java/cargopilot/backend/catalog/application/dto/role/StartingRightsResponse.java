package cargopilot.backend.catalog.application.dto.role;

import java.util.List;

/** What a role may do in a new company. */
public record StartingRightsResponse(StartingRoleResponse role, List<StartingControlResponse> controls, int version) {}
