package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.catalog.application.port.in.CatalogStartService;
import cargopilot.backend.catalog.application.port.out.ServedDatabases;
import cargopilot.backend.catalog.application.port.out.TenantDatabaseStore;
import cargopilot.backend.catalog.domain.model.TenantConnection;
import cargopilot.backend.catalog.domain.model.TenantState;
import org.springframework.stereotype.Service;

@Service
class CatalogStartServiceImpl implements CatalogStartService {
    private final CatalogCopy copy;
    private final TenantDatabaseStore databases;
    private final ServedDatabases served;

    CatalogStartServiceImpl(CatalogCopy copy, TenantDatabaseStore databases, ServedDatabases served) {
        this.copy = copy;
        this.databases = databases;
        this.served = served;
    }

    @Override
    public void start() {
        copy.load();
        served.openAll(databases.findByTenantState(TenantState.ACTIVE).stream().map(TenantConnection::of).toList());
        copy.mustHaveAgreed();
    }
}
