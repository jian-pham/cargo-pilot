package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.crypto.EncryptedPassword;
import dev.cargopilot.catalog.entity.TenantDatabase;

/** A copy of the stored connection that outlives the transaction it was read in. The password stays encrypted. */
record TenantConnection(String tenant, String url, String username, EncryptedPassword password, int poolSize) {
    static TenantConnection of(TenantDatabase database) {
        return of(database.getTenant().getCode(), database);
    }

    static TenantConnection of(String tenant, TenantDatabase database) {
        String url = "jdbc:postgresql://" + database.getHost() + ":" + database.getPort() + "/" + database.getDatabaseName();
        return new TenantConnection(tenant, url, database.getUsername(), database.getPassword(), database.getPoolSize());
    }
}
