package cargopilot.backend.catalog.adapter.in.startup;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.port.in.SeedService;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Development only: gives the seeded companies their connections, encrypted with this machine's own key. It looks at
 * every start, because the same volume is used from the host and from a container, with another address and another key.
 */
@Component
@Profile("dev")
class DevelopmentSeed {
    /** @param server host:port of the one PostgreSQL that holds all databases */
    @ConfigurationProperties("cargopilot.catalog.seed")
    record SeedProperties(String server, int poolSize, Map<String, Login> tenants) {}

    record Login(String database, String username, String password) {
        @Override
        public String toString() {
            return username + "@" + database;
        }
    }

    private final SeedProperties properties;
    private final SeedService seeds;

    DevelopmentSeed(SeedProperties properties, SeedService seeds) {
        this.properties = properties;
        this.seeds = seeds;
    }

    void run() {
        String host = properties.server().replaceFirst(":\\d+$", "");
        int port = Integer.parseInt(properties.server().substring(host.length() + 1));
        var wanted = new LinkedHashMap<String, DatabaseConnection>();
        properties.tenants().forEach((code, login) ->
                wanted.put(code, new DatabaseConnection(host, port, login.database(), login.username(), login.password(), properties.poolSize())));
        seeds.connect(wanted);
    }
}
