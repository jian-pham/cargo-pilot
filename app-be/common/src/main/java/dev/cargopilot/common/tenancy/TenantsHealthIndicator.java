package dev.cargopilot.common.tenancy;

import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class TenantsHealthIndicator implements HealthIndicator {
    private final TenantProperties properties;
    private final JdbcClient jdbc;

    TenantsHealthIndicator(TenantProperties properties, JdbcClient jdbc) {
        this.properties = properties;
        this.jdbc = jdbc;
    }

    @Override
    public Health health() {
        try {
            for (String tenant : properties.tenants().keySet()) {
                TenantContext.call(tenant, () -> jdbc.sql("select 1").query(Integer.class).single());
            }
            return Health.up().build();
        } catch (RuntimeException e) {
            return Health.down(e).build();
        }
    }
}
