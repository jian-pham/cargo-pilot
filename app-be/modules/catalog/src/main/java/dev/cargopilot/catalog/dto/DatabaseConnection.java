package dev.cargopilot.catalog.dto;

import dev.cargopilot.common.web.Problem;
import java.nio.charset.StandardCharsets;

/**
 * How to open a company's database, as an administrator enters it. The parts are checked one by one and there is no
 * free JDBC address: its parameters can load classes, or switch encryption off, unnoticed.
 */
public record DatabaseConnection(String host, int port, String databaseName, String username, String password, int poolSize) {
    private static final String NAME = "[A-Za-z0-9_][A-Za-z0-9_-]{0,62}";
    private static final int MAX_PASSWORD_BYTES = 256;
    private static final int MAX_POOL_SIZE = 50;

    public DatabaseConnection {
        require(host != null && host.matches("[A-Za-z0-9][A-Za-z0-9.-]{0,252}"), "host");
        require(port >= 1 && port <= 65535, "port");
        require(databaseName != null && databaseName.matches(NAME), "databaseName");
        require(username != null && username.matches(NAME), "username");
        // RSA with this key size and padding takes 318 bytes at most.
        require(password != null && !password.isBlank() && password.getBytes(StandardCharsets.UTF_8).length <= MAX_PASSWORD_BYTES, "password");
        require(poolSize >= 1 && poolSize <= MAX_POOL_SIZE, "poolSize");
    }

    private static void require(boolean valid, String field) {
        if (!valid) {
            throw Problem.field(field, "invalid");
        }
    }

    /** A record prints every field by itself; the password must not reach a log that way. */
    @Override
    public String toString() {
        return username + "@" + host + ":" + port + "/" + databaseName;
    }
}
