package cargopilot.backend.common.tenancy.config;

import java.util.List;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param locations directories that hold one directory of migrations for each schema
 * @param sampleLocations development only: more of such directories, with known passwords and invented records
 * @param sampleTenants the companies that get the samples. Every other one starts empty, as in production
 * @param outOfOrder development only: the seed migrations are numbered from 1000, so a database that has
 *     them would refuse every later migration
 */
@ConfigurationProperties("cargopilot.migration")
public record MigrationProperties(List<String> locations, List<String> sampleLocations, Set<String> sampleTenants, boolean outOfOrder) {
    public MigrationProperties {
        sampleLocations = sampleLocations == null ? List.of() : sampleLocations;
        sampleTenants = sampleTenants == null ? Set.of() : sampleTenants;
    }
}
