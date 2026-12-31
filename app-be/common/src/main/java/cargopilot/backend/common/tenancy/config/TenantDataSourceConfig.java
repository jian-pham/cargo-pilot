package cargopilot.backend.common.tenancy.config;

import cargopilot.backend.common.tenancy.ModuleSchema;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import java.sql.Connection;
import javax.sql.DataSource;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.datasource.AbstractDataSource;

/** One database per company, one schema per module in it. */
@Configuration
class TenantDataSourceConfig {
    @Bean
    ModuleSchema commonSchema() {
        return new ModuleSchema("common");
    }

    /** The registry is looked up late: it reads companies through JPA, whose setup asks for this data source first. */
    @Bean
    DataSource dataSource(ObjectProvider<TenantRegistry> tenants) {
        return new RoutingDataSource(tenants);
    }

    private static class RoutingDataSource extends AbstractDataSource {
        private final ObjectProvider<TenantRegistry> tenants;

        RoutingDataSource(ObjectProvider<TenantRegistry> tenants) {
            this.tenants = tenants;
        }

        @Override
        public Connection getConnection() {
            String tenant = TenantContext.current();
            if (tenant == null) {
                // No default and no fallback: a query without a company must fail, never read someone else's data.
                throw new IllegalStateException("no company is set for this work");
            }
            return tenants.getObject().connect(tenant);
        }

        @Override
        public Connection getConnection(String username, String password) {
            throw new UnsupportedOperationException("the catalog decides which user opens a database");
        }
    }
}
