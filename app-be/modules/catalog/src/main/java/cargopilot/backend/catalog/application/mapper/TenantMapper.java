package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.application.dto.subscription.SubscriptionResponse;
import cargopilot.backend.catalog.application.dto.tenant.ConnectionResponse;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.dto.tenant.TenantRow;
import cargopilot.backend.catalog.domain.model.Subscription;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantDatabase;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(uses = FailureTexts.class)
public interface TenantMapper {
    @Mapping(target = "customerCode", source = "tenant.customer.code")
    @Mapping(target = "customerName", source = "tenant.customer.name")
    @Mapping(target = "version", source = "tenant.version")
    @Mapping(target = "connection", source = "database")
    @Mapping(target = "subscriptions", source = "subscriptions")
    TenantResponse toResponse(Tenant tenant, TenantDatabase database, List<Subscription> subscriptions);

    ConnectionResponse toResponse(TenantDatabase database);

    @Mapping(target = "packageCode", source = "subscribed.code")
    @Mapping(target = "packageName", source = "subscribed.name")
    SubscriptionResponse toResponse(Subscription subscription);

    /** @param current the subscription in force today, or null */
    @Mapping(target = "customerName", source = "tenant.customer.name")
    @Mapping(target = "packageName", source = "current.subscribed.name")
    @Mapping(target = "endsOn", source = "current.endsOn")
    TenantRow toRow(Tenant tenant, Subscription current);
}
