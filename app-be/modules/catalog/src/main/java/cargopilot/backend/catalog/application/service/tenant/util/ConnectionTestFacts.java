package cargopilot.backend.catalog.application.service.tenant.util;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;

/** @param result OK, or the name of the reason */
public record ConnectionTestFacts(String host, int port, String databaseName, String username, String result) {
    public static ConnectionTestFacts of(DatabaseConnection c, String result) {
        return new ConnectionTestFacts(c.host(), c.port(), c.databaseName(), c.username(), result);
    }
}
