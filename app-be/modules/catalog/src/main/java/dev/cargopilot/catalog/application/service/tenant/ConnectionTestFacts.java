package dev.cargopilot.catalog.application.service.tenant;

import dev.cargopilot.catalog.application.dto.tenant.DatabaseConnection;

/** @param result OK, or the name of the reason */
record ConnectionTestFacts(String host, int port, String databaseName, String username, String result) {
    static ConnectionTestFacts of(DatabaseConnection c, String result) {
        return new ConnectionTestFacts(c.host(), c.port(), c.databaseName(), c.username(), result);
    }
}
