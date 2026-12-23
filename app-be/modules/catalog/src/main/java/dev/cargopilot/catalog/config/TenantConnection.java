package dev.cargopilot.catalog.config;

import dev.cargopilot.catalog.entity.EncryptedPassword;
import dev.cargopilot.catalog.entity.TenantDatabase;

/** A copy of the stored connection that outlives the transaction it was read in. The password stays encrypted. */
public record TenantConnection(String tenant, String url, String username, EncryptedPassword password, int poolSize) {
    public static TenantConnection of(TenantDatabase database) {
        return of(database.getTenant().getCode(), database);
    }

    public static TenantConnection of(String tenant, TenantDatabase database) {
        String url = url(database.getHost(), database.getPort(), database.getDatabaseName());
        return new TenantConnection(tenant, url, database.getUsername(), database.getPassword(), database.getPoolSize());
    }

    static String url(String host, int port, String database) {
        return "jdbc:postgresql://" + host + ":" + port + "/" + database;
    }
}
