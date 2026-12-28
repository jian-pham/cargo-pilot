package dev.cargopilot.catalog.adapter.out.tenantdb;

import dev.cargopilot.catalog.application.dto.tenant.DatabaseConnection;
import dev.cargopilot.catalog.domain.model.ConnectionFailure;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Optional;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Tries a connection that is not stored, changes nothing there, and closes it. */
@Component
public class ConnectionCheck {
    private static final Logger log = LoggerFactory.getLogger(ConnectionCheck.class);

    private final PoolProperties properties;

    ConnectionCheck(PoolProperties properties) {
        this.properties = properties;
    }

    /** Empty when it works. Activating creates a schema for each module, so the right to do that is asked for as well. */
    public Optional<ConnectionFailure> failureOf(DatabaseConnection wanted) {
        String seconds = String.valueOf(Math.max(1, properties.connectTimeout().toSeconds()));
        var settings = new Properties();
        settings.setProperty("user", wanted.username());
        settings.setProperty("password", wanted.password());
        settings.setProperty("connectTimeout", seconds);
        settings.setProperty("loginTimeout", seconds);
        settings.setProperty("socketTimeout", seconds);
        try (var connection = DriverManager.getConnection(TenantConnection.url(wanted.host(), wanted.port(), wanted.databaseName()), settings);
                var statement = connection.createStatement();
                var answer = statement.executeQuery("select has_database_privilege(current_database(), 'CREATE')")) {
            return answer.next() && answer.getBoolean(1) ? Optional.empty() : Optional.of(ConnectionFailure.NO_RIGHT_TO_CREATE);
        } catch (SQLException e) {
            log.info("A tested connection to {} failed: {}", wanted, FailureReason.of(e));
            return Optional.of(FailureReason.kindOf(e));
        }
    }
}
