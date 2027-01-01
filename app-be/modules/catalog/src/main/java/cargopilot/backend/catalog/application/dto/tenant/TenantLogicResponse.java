package cargopilot.backend.catalog.application.dto.tenant;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.saving.StepOrders;
import java.util.List;

/**
 * @param version of the tenant
 * @param orders in which the options of each record run now
 */
public record TenantLogicResponse(String code, int version, List<LogicOptionView> options, List<StepOrders.RecordOrder> orders) {}
