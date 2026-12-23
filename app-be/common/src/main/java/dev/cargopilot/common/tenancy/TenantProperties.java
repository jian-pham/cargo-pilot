package dev.cargopilot.common.tenancy;

import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param tenants company code to JDBC URL */
@ConfigurationProperties("cargopilot.datasource")
public record TenantProperties(
        String username, String password, int poolSize, String[] migrationLocations, Map<String, String> tenants) {}
