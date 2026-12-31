package cargopilot.backend.catalog.application.service.tenant;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.port.in.SeedService;
import cargopilot.backend.catalog.application.port.out.PasswordCipher;
import cargopilot.backend.catalog.application.port.out.TenantDatabaseStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.TenantDatabase;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Profile("dev")
class SeedServiceImpl implements SeedService {
    private final TenantStore tenants;
    private final TenantDatabaseStore databases;
    private final PasswordCipher cipher;

    SeedServiceImpl(TenantStore tenants, TenantDatabaseStore databases, PasswordCipher cipher) {
        this.tenants = tenants;
        this.databases = databases;
        this.cipher = cipher;
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void connect(Map<String, DatabaseConnection> wanted) {
        wanted.forEach(this::connect);
    }

    private void connect(String code, DatabaseConnection wanted) {
        var database = databases.findByTenantCode(code).orElseGet(() -> new TenantDatabase(tenants.findByCode(code).orElseThrow()));
        database.connectTo(wanted.host(), wanted.port(), wanted.databaseName(), wanted.poolSize());
        if (!wanted.username().equals(database.getUsername()) || !wanted.password().equals(storedPassword(database))) {
            database.signInAs(wanted.username(), cipher.encrypt(wanted.password()));
        }
        databases.save(database);
    }

    /** Null when the key that encrypted it is gone, as after a container was made again. */
    private String storedPassword(TenantDatabase database) {
        try {
            return cipher.decrypt(database.getPassword());
        } catch (IllegalStateException e) {
            return null;
        }
    }
}
