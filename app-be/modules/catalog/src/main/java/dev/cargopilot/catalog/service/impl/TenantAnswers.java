package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.dto.TenantResponse;
import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.mapper.TenantMapper;
import dev.cargopilot.catalog.repository.SubscriptionRepository;
import dev.cargopilot.catalog.repository.TenantDatabaseRepository;
import dev.cargopilot.common.error.Problem;
import org.springframework.stereotype.Component;

/** A company as it is answered, with its connection and subscriptions. Used inside the transaction that read or changed it. */
@Component
class TenantAnswers {
    private final TenantDatabaseRepository databases;
    private final SubscriptionRepository subscriptions;
    private final TenantMapper mapper;

    TenantAnswers(TenantDatabaseRepository databases, SubscriptionRepository subscriptions, TenantMapper mapper) {
        this.databases = databases;
        this.subscriptions = subscriptions;
        this.mapper = mapper;
    }

    TenantResponse of(String code) {
        return of(databases.findByTenantCode(code).orElseThrow(() -> Problem.notFound("tenant", code)));
    }

    TenantResponse of(TenantDatabase database) {
        // Flushed here so that the answer carries the new version.
        databases.flush();
        var tenant = database.getTenant();
        return mapper.toResponse(tenant, database, subscriptions.findByTenantIdOrderByStartsOnDesc(tenant.getId()));
    }
}
