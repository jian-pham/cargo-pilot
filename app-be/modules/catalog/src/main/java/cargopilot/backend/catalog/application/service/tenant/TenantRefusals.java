package cargopilot.backend.catalog.application.service.tenant;

import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.model.ConnectionFailure;
import cargopilot.backend.catalog.domain.model.Customer;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.error.Problem;
import java.util.List;

/** Why something cannot be done with a company now. */
final class TenantRefusals {
    private TenantRefusals() {}

    static void requireActive(Customer customer) {
        if (!customer.isActive()) {
            throw Problem.of(CatalogError.CUSTOMER_STATE, "not possible while the customer is " + customer.getState());
        }
    }

    static void requireState(Tenant tenant, TenantState... allowed) {
        if (!List.of(allowed).contains(tenant.getState())) {
            throw Problem.of(CatalogError.TENANT_STATE, "not possible while the company is " + tenant.getState());
        }
    }

    static Problem notConnected(ConnectionFailure reason) {
        return Problem.of(CatalogError.CONNECTION_FAILED, reason.name(), reason);
    }
}
