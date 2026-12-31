package cargopilot.backend.catalog.adapter.out.tenantdb;

import cargopilot.backend.catalog.application.port.out.PasswordCipher;
import cargopilot.backend.catalog.domain.model.TenantConnection;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.stereotype.Component;

/** Makes the connection pool of one company. */
@Component
class TenantDataSources {
    private final PoolProperties properties;
    private final PasswordCipher cipher;

    TenantDataSources(PoolProperties properties, PasswordCipher cipher) {
        this.properties = properties;
        this.cipher = cipher;
    }

    HikariDataSource of(TenantConnection connection) {
        long timeout = properties.connectTimeout().toMillis();
        long seconds = Math.max(1, properties.connectTimeout().toSeconds() - 1);
        var pool = new HikariDataSource();
        pool.setPoolName("tenant-" + connection.tenant());
        pool.setJdbcUrl(url(connection.host(), connection.port(), connection.databaseName()));
        pool.setUsername(connection.username());
        pool.setPassword(cipher.decrypt(connection.password()));
        pool.setMaximumPoolSize(connection.poolSize());
        pool.setMinimumIdle(0);
        pool.setIdleTimeout(properties.idleTimeout().toMillis());
        pool.setConnectionTimeout(timeout);
        // Shorter than the pool's own limit, so that the failure says why. loginTimeout covers a server that accepts and stays silent.
        pool.addDataSourceProperty("connectTimeout", String.valueOf(seconds));
        pool.addDataSourceProperty("loginTimeout", String.valueOf(seconds));
        pool.addDataSourceProperty("tcpKeepAlive", "true");
        return pool;
    }

    static String url(String host, int port, String database) {
        return "jdbc:postgresql://" + host + ":" + port + "/" + database;
    }
}
