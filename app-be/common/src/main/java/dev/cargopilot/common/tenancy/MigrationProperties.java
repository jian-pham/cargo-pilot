package dev.cargopilot.common.tenancy;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param locations directories that hold one directory of migrations for each schema
 * @param outOfOrder development only: the seed migrations are numbered from 1000, so a database that has
 *     them would refuse every later migration
 */
@ConfigurationProperties("cargopilot.migration")
record MigrationProperties(String[] locations, boolean outOfOrder) {}
