package dev.cargopilot.catalog.adapter.in.startup;

import dev.cargopilot.catalog.adapter.out.tenantdb.TenantConnection;
import dev.cargopilot.catalog.adapter.out.tenantdb.TenantPools;
import dev.cargopilot.catalog.application.port.out.TenantDatabaseStore;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy;
import dev.cargopilot.catalog.domain.model.TenantState;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;

/** Opens the active companies when all beans exist, and before the first request or scheduled job. */
@Component
class CatalogStartup implements SmartInitializingSingleton {
    private final ObjectProvider<DevelopmentSeed> seed;
    private final TenantDatabaseStore databases;
    private final TenantPools pools;
    private final CatalogCopy copy;

    CatalogStartup(ObjectProvider<DevelopmentSeed> seed, TenantDatabaseStore databases, TenantPools pools, CatalogCopy copy) {
        this.seed = seed;
        this.databases = databases;
        this.pools = pools;
        this.copy = copy;
    }

    @Override
    public void afterSingletonsInstantiated() {
        seed.ifAvailable(DevelopmentSeed::run);
        copy.load();
        pools.openAll(databases.findByTenantState(TenantState.ACTIVE).stream().map(TenantConnection::of).toList());
        copy.mustHaveAgreed();
    }
}
