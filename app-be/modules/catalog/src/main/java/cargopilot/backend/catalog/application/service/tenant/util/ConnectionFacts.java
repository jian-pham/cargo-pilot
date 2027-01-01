package cargopilot.backend.catalog.application.service.tenant.util;

import cargopilot.backend.catalog.domain.model.TenantDatabase;

/** The key id stands for the password: it is enough to see that the password was entered again. */
public record ConnectionFacts(String host, int port, String databaseName, String username, String keyId, int poolSize) {
    public static ConnectionFacts of(TenantDatabase d) {
        return new ConnectionFacts(d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
    }
}
