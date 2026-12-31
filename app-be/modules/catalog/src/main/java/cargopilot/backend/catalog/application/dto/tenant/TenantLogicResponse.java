package cargopilot.backend.catalog.application.dto.tenant;

import cargopilot.backend.common.logic.LogicOptionView;
import java.util.List;

/** @param version of the tenant */
public record TenantLogicResponse(String code, int version, List<LogicOptionView> options) {}
