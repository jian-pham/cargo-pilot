package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.DatabaseConnection;
import dev.cargopilot.catalog.dto.NewTenant;
import dev.cargopilot.catalog.dto.TenantStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** Adds companies and changes how they are served, without a restart. No API calls this yet. */
public interface TenantService {
    /** Records the company and its connection. Nothing is opened, and nobody can use it, until it is activated. */
    TenantStatus register(@NotNull @Valid NewTenant request, @NotNull @Valid DatabaseConnection connection);

    /** Tests the connection and migrates the database first. When that fails the state stays, and the answer says why. */
    TenantStatus activate(String code);

    /** From the moment this returns every request of the company is refused, also with a token that is still valid. */
    TenantStatus suspend(String code);

    /** An active company moves only when the new database works, and otherwise stays on the old one. */
    TenantStatus changeConnection(String code, @NotNull @Valid DatabaseConnection connection);
}
