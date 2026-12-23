package dev.cargopilot.common.tenancy;

import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param migrateOutOfOrder development only: the seed migrations are numbered from 1000, so a database that has
 *     them would refuse every later migration
 * @param tenants company code to JDBC URL
 */
@ConfigurationProperties("cargopilot.datasource")
public record TenantProperties(
        String username, String password, int poolSize, String[] migrationLocations, boolean migrateOutOfOrder, Map<String, String> tenants) {}
