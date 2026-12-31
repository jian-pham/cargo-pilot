package cargopilot.backend.catalog.adapter.out.tenantdb;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.port.out.ConnectionCheck;
import cargopilot.backend.catalog.domain.model.ConnectionFailure;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Optional;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
class JdbcConnectionCheck implements ConnectionCheck {
    private static final Logger log = LoggerFactory.getLogger(JdbcConnectionCheck.class);

    private final PoolProperties properties;

    JdbcConnectionCheck(PoolProperties properties) {
        this.properties = properties;
    }

    @Override
    public Optional<ConnectionFailure> failureOf(DatabaseConnection wanted) {
        String seconds = String.valueOf(Math.max(1, properties.connectTimeout().toSeconds()));
        var settings = new Properties();
        settings.setProperty("user", wanted.username());
        settings.setProperty("password", wanted.password());
        settings.setProperty("connectTimeout", seconds);
        settings.setProperty("loginTimeout", seconds);
        settings.setProperty("socketTimeout", seconds);
        try (var connection = DriverManager.getConnection(TenantDataSources.url(wanted.host(), wanted.port(), wanted.databaseName()), settings);
                var statement = connection.createStatement();
                var answer = statement.executeQuery("select has_database_privilege(current_database(), 'CREATE')")) {
            return answer.next() && answer.getBoolean(1) ? Optional.empty() : Optional.of(ConnectionFailure.NO_RIGHT_TO_CREATE);
        } catch (SQLException e) {
            log.info("A tested connection to {} failed: {}", wanted, FailureReason.of(e));
            return Optional.of(FailureReason.kindOf(e));
        }
    }
}
