package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.dto.tenant.NewTenant;
import cargopilot.backend.catalog.application.dto.tenant.TenantChange;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.dto.tenant.TenantRow;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.Collection;

/** Adds companies and changes how they are served, without a restart. Each change is logged, and no answer has a password. */
public interface TenantService {
    /** @param state null for all. @param customer the code of one customer, or null for all */
    PageResult<TenantRow> list(PageQuery query, TenantState state, String customer);

    TenantResponse get(String code);

    /** Records the company, its connection and its first subscription. Nothing is opened, and nobody can use it, until it is activated. */
    TenantResponse register(@NotNull @Valid NewTenant request);

    /** Refused when {@code request.version()} is no longer the version of the record. */
    TenantResponse change(String code, @NotNull @Valid TenantChange request);

    /** Opens a connection and closes it again. Refused with the reason when that fails. Nothing is stored but a line in the log. */
    void testConnection(@NotNull @Valid DatabaseConnection connection);

    /** Tests the connection and migrates the database first. When that fails the state stays, and the answer says why. */
    TenantResponse activate(String code);

    /** From the moment this returns every request of the company is refused, also with a token that is still valid. */
    TenantResponse suspend(String code);

    /** An active company moves only when the new database works, and otherwise stays on the old one. */
    TenantResponse changeConnection(String code, @NotNull @Valid DatabaseConnection connection);

    /** For companies that were suspended together with their customer: closes their connections. */
    void stopServing(Collection<String> codes);
}
