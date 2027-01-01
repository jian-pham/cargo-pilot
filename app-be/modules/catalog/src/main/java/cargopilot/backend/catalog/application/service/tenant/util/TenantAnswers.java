package cargopilot.backend.catalog.application.service.tenant.util;

import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.mapper.TenantMapper;
import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.application.port.out.TenantDatabaseStore;
import cargopilot.backend.catalog.domain.model.TenantDatabase;
import cargopilot.backend.common.error.Problem;
import org.springframework.stereotype.Component;

/** A company as it is answered, with its connection and subscriptions. Used inside the transaction that read or changed it. */
@Component
public class TenantAnswers {
    private final TenantDatabaseStore databases;
    private final SubscriptionStore subscriptions;
    private final TenantMapper mapper;

    TenantAnswers(TenantDatabaseStore databases, SubscriptionStore subscriptions, TenantMapper mapper) {
        this.databases = databases;
        this.subscriptions = subscriptions;
        this.mapper = mapper;
    }

    public TenantResponse of(String code) {
        return of(existing(code));
    }

    public TenantDatabase existing(String code) {
        return databases.findByTenantCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }

    public TenantResponse of(TenantDatabase database) {
        // Flushed here so that the answer carries the new version.
        databases.flush();
        var tenant = database.getTenant();
        return mapper.toResponse(tenant, database, subscriptions.findByTenantIdOrderByStartsOnDesc(tenant.getId()));
    }
}
