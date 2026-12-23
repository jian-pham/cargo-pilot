package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.ConnectionResponse;
import dev.cargopilot.catalog.dto.SubscriptionResponse;
import dev.cargopilot.catalog.dto.TenantResponse;
import dev.cargopilot.catalog.dto.TenantRow;
import dev.cargopilot.catalog.entity.Subscription;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.entity.TenantDatabase;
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
