package dev.cargopilot.catalog.dto;

import dev.cargopilot.common.logic.LogicOptionView;
import java.util.List;

/** @param version of the tenant */
public record TenantLogicResponse(String code, int version, List<LogicOptionView> options) {}
