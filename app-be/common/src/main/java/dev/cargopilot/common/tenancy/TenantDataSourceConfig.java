package dev.cargopilot.common.tenancy;

import com.zaxxer.hikari.HikariDataSource;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.datasource.lookup.AbstractRoutingDataSource;

/** One database per company, one schema per module in it. All are migrated before the pools are handed out. */
@Configuration
class TenantDataSourceConfig {
    @Bean
    ModuleSchema commonSchema() {
        return new ModuleSchema("common");
    }

    @Bean
    DataSource dataSource(TenantProperties properties, List<ModuleSchema> modules) {
        Map<Object, Object> targets = new HashMap<>();
        properties.tenants().forEach((tenant, url) -> {
            var pool = new HikariDataSource();
            pool.setPoolName("tenant-" + tenant);
            pool.setJdbcUrl(url);
            pool.setUsername(properties.username());
            pool.setPassword(properties.password());
            pool.setMaximumPoolSize(properties.poolSize());
            for (ModuleSchema module : modules) {
                String[] locations = Arrays.stream(properties.migrationLocations()).map(l -> l + "/" + module.name()).toArray(String[]::new);
                Flyway.configure().dataSource(pool).schemas(module.name()).locations(locations)
                        .outOfOrder(properties.migrateOutOfOrder()).load().migrate();
            }
            targets.put(tenant, pool);
        });
        var routing = new RoutingDataSource();
        routing.setTargetDataSources(targets);
        // No default and no fallback: a query without a company must fail, never read someone else's data.
        routing.setLenientFallback(false);
        return routing;
    }

    private static class RoutingDataSource extends AbstractRoutingDataSource implements AutoCloseable {
        @Override
        protected Object determineCurrentLookupKey() {
            return TenantContext.current();
        }

        @Override
        public void close() {
            getResolvedDataSources().values().forEach(pool -> ((HikariDataSource) pool).close());
        }
    }
}
