package dev.cargopilot.catalog.entity;

import dev.cargopilot.catalog.crypto.EncryptedPassword;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

/** Where one company's data is and how to open it. The password is only ever held encrypted. */
@Entity
@Table(schema = "catalog")
public class TenantDatabase extends BaseEntity {
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    private Tenant tenant;

    private String host;
    private int port;
    private String databaseName;
    private String username;
    private String encryptedPassword;
    private String keyId;
    private int poolSize;

    protected TenantDatabase() {}

    public TenantDatabase(Tenant tenant) {
        this.tenant = tenant;
    }

    public void connectTo(String host, int port, String databaseName, int poolSize) {
        this.host = host;
        this.port = port;
        this.databaseName = databaseName;
        this.poolSize = poolSize;
    }

    public void signInAs(String username, EncryptedPassword password) {
        this.username = username;
        this.encryptedPassword = password.ciphertext();
        this.keyId = password.keyId();
    }

    public Tenant getTenant() {
        return tenant;
    }

    public String getHost() {
        return host;
    }

    public int getPort() {
        return port;
    }

    public String getDatabaseName() {
        return databaseName;
    }

    public String getUsername() {
        return username;
    }

    public EncryptedPassword getPassword() {
        return new EncryptedPassword(keyId, encryptedPassword);
    }

    public int getPoolSize() {
        return poolSize;
    }
}
