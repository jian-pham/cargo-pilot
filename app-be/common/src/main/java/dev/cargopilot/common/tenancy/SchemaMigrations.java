package dev.cargopilot.common.tenancy;

import java.util.Arrays;
import java.util.List;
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
    public void migrateTenant(DataSource database) {
        modules.forEach(module -> migrate(database, module.name()));
    }

    public void migrate(DataSource database, String schema) {
        String[] locations = Arrays.stream(properties.locations()).map(l -> l + "/" + schema).toArray(String[]::new);
        Flyway.configure().dataSource(database).schemas(schema).locations(locations)
                .outOfOrder(properties.outOfOrder()).load().migrate();
    }
}
