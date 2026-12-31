package cargopilot.backend.catalog;

import static cargopilot.backend.RunningApplication.DB;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.UUID;

/** What the operator does by hand on the database server. */
public final class TestDatabases {
    private TestDatabases() {}

    public static Connection connect(String database, String user, String password) throws SQLException {
        return DriverManager.getConnection("jdbc:postgresql://" + DB.getHost() + ":" + DB.getMappedPort(5432) + "/" + database, user, password);
    }

    public static void server(String... statements) throws SQLException {
        try (var connection = connect("postgres", DB.getUsername(), DB.getPassword()); var statement = connection.createStatement()) {
            for (String sql : statements) {
                statement.execute(sql);
            }
        }
    }

    /** What a company needs before it is registered: a database and a user, both of this name. */
    public static DatabaseConnection empty(String name) throws SQLException {
        String password = "secret-" + UUID.randomUUID();
        server("create role " + name + " login password '" + password + "'", "create database " + name + " owner " + name,
                "revoke all on database " + name + " from public");
        return new DatabaseConnection(DB.getHost(), DB.getMappedPort(5432), name, name, password, 3);
    }

    public static void kill(String database) throws SQLException {
        server("alter database " + database + " allow_connections false",
                "select pg_terminate_backend(pid) from pg_stat_activity where datname = '" + database + "'");
    }
}
