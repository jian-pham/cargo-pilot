package dev.cargopilot.catalog.dto;

import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.constant.TenantState;

/** @param reason why the last activation failed, or null */
public record TenantStatus(String code, TenantState state, String reason) {
    public static TenantStatus of(Tenant tenant) {
        return new TenantStatus(tenant.getCode(), tenant.getState(), tenant.getStateReason());
    }
}
