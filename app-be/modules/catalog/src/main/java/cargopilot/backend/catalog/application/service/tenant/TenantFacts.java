package cargopilot.backend.catalog.application.service.tenant;

import cargopilot.backend.catalog.domain.model.Tenant;

/** What can be changed of a company itself, for the audit log. */
record TenantFacts(String name, String language) {
    static TenantFacts of(Tenant tenant) {
        return new TenantFacts(tenant.getName(), tenant.getLanguage());
    }
}
