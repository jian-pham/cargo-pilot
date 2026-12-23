package dev.cargopilot.catalog.config;

import dev.cargopilot.catalog.service.PasswordCipherService;
import dev.cargopilot.catalog.dto.DatabaseConnection;
import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.repository.TenantDatabaseRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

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
    private final TenantRepository tenants;
    private final TenantDatabaseRepository databases;
    private final PasswordCipherService cipher;

    DevelopmentSeed(SeedProperties properties, TenantRepository tenants, TenantDatabaseRepository databases, PasswordCipherService cipher) {
        this.properties = properties;
        this.tenants = tenants;
        this.databases = databases;
        this.cipher = cipher;
    }

    @Transactional("catalogTransactionManager")
    public void run() {
        String host = properties.server().replaceFirst(":\\d+$", "");
        int port = Integer.parseInt(properties.server().substring(host.length() + 1));
        properties.tenants().forEach((code, login) ->
                connect(code, new DatabaseConnection(host, port, login.database(), login.username(), login.password(), properties.poolSize())));
    }

    private void connect(String code, DatabaseConnection wanted) {
        var database = databases.findByTenantCode(code).orElseGet(() -> new TenantDatabase(tenants.findByCode(code).orElseThrow()));
        database.connectTo(wanted.host(), wanted.port(), wanted.databaseName(), wanted.poolSize());
        if (!wanted.username().equals(database.getUsername()) || !wanted.password().equals(storedPassword(database))) {
            database.signInAs(wanted.username(), cipher.encrypt(wanted.password()));
        }
        databases.save(database);
    }

    /** Null when the key that encrypted it is gone, as after a container was made again. */
    private String storedPassword(TenantDatabase database) {
        try {
            return cipher.decrypt(database.getPassword());
        } catch (IllegalStateException e) {
            return null;
        }
    }
}
