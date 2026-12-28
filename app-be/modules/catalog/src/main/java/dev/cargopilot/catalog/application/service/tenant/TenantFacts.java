package dev.cargopilot.catalog.application.service.tenant;

import dev.cargopilot.catalog.domain.model.Tenant;

/** What can be changed of a company itself, for the audit log. */
record TenantFacts(String name, String language) {
    static TenantFacts of(Tenant tenant) {
        return new TenantFacts(tenant.getName(), tenant.getLanguage());
    }
}
