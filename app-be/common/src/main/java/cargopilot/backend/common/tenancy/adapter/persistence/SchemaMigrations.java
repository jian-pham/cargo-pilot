package cargopilot.backend.common.tenancy.adapter.persistence;

import cargopilot.backend.common.tenancy.ModuleSchema;
import cargopilot.backend.common.tenancy.config.MigrationProperties;
import java.util.List;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.stereotype.Component;

/** Brings a database up to date. Each schema has a migration history of its own. */
@Component
public class SchemaMigrations {
    private final MigrationProperties properties;
    private final List<ModuleSchema> modules;

    SchemaMigrations(MigrationProperties properties, List<ModuleSchema> modules) {
        this.properties = properties;
        this.modules = modules;
    }

    /** Every module's schema, in one company's database. */
    public void migrateTenant(String tenant, DataSource database) {
        boolean samples = properties.sampleTenants().contains(tenant);
        modules.forEach(module -> migrate(database, module.name(), samples));
    }

    public void migrateCatalog(DataSource database, String schema) {
        migrate(database, schema, true);
    }

    private void migrate(DataSource database, String schema, boolean samples) {
        String[] locations = Stream.concat(properties.locations().stream(), samples ? properties.sampleLocations().stream() : Stream.empty())
                .map(l -> l + "/" + schema).toArray(String[]::new);
        Flyway.configure().dataSource(database).schemas(schema).locations(locations)
                .outOfOrder(properties.outOfOrder()).load().migrate();
    }
}
