package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.tenant.LogicChange;
import cargopilot.backend.catalog.application.dto.tenant.TenantLogicResponse;
import java.util.Locale;

/** How the system calculates and decides for one company (ADR 0036). */
public interface TenantLogicService {
    TenantLogicResponse logic(String code, Locale locale);

    /** Counts from the next save of the company. Refused when {@code body.version()} is no longer the version of the tenant. */
    TenantLogicResponse change(String code, LogicChange body, Locale locale);
}
