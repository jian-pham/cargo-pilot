package cargopilot.backend.catalog.application.service.tenant;

import cargopilot.backend.catalog.domain.model.TenantDatabase;

/** The key id stands for the password: it is enough to see that the password was entered again. */
record ConnectionFacts(String host, int port, String databaseName, String username, String keyId, int poolSize) {
    static ConnectionFacts of(TenantDatabase d) {
        return new ConnectionFacts(d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
    }
}
