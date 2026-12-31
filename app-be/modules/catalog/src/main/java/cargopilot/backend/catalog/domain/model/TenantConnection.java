package cargopilot.backend.catalog.domain.model;

/** A copy of the stored connection that outlives the transaction it was read in. The password stays encrypted. */
public record TenantConnection(String tenant, String host, int port, String databaseName, String username, EncryptedPassword password, int poolSize) {
    public static TenantConnection of(TenantDatabase database) {
        return of(database.getTenant().getCode(), database);
    }

    public static TenantConnection of(String tenant, TenantDatabase database) {
        return new TenantConnection(tenant, database.getHost(), database.getPort(), database.getDatabaseName(), database.getUsername(), database.getPassword(),
                database.getPoolSize());
    }
}
