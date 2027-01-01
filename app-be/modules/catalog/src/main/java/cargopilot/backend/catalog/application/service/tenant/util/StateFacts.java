package cargopilot.backend.catalog.application.service.tenant.util;

import cargopilot.backend.catalog.domain.model.Tenant;

/** Whether a company is served, for the audit log. */
public record StateFacts(String state, String reason) {
    public static StateFacts of(Tenant tenant) {
        return new StateFacts(tenant.getState().name(), tenant.getStateReason() == null ? null : tenant.getStateReason().name());
    }
}
