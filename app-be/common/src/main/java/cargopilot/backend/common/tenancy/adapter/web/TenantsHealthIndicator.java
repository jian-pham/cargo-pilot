package cargopilot.backend.common.tenancy.adapter.web;

import cargopilot.backend.common.tenancy.port.TenantRegistry;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.stereotype.Component;

/**
 * One company's dead database must not take the application out of service for the others, so this is down only
 * when no company can work. The outbox relay uses every database each second, so the marks read here are fresh.
 */
@Component
class TenantsHealthIndicator implements HealthIndicator {
    private final TenantRegistry tenants;

    TenantsHealthIndicator(TenantRegistry tenants) {
        this.tenants = tenants;
    }

    @Override
    public Health health() {
        int active = tenants.active().size();
        int available = tenants.available().size();
        var health = active > 0 && available == 0 ? Health.down() : Health.up();
        return health.withDetail("active", active).withDetail("available", available).build();
    }
}
