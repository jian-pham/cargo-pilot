package dev.cargopilot.catalog.config;

import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.repository.TenantDatabaseRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;

/** Opens the active companies when all beans exist, and before the first request or scheduled job. */
@Component
class CatalogStartup implements SmartInitializingSingleton {
    private final ObjectProvider<DevelopmentSeed> seed;
    private final TenantDatabaseRepository databases;
    private final TenantPools pools;

    CatalogStartup(ObjectProvider<DevelopmentSeed> seed, TenantDatabaseRepository databases, TenantPools pools) {
        this.seed = seed;
        this.databases = databases;
        this.pools = pools;
    }

    @Override
    public void afterSingletonsInstantiated() {
        seed.ifAvailable(DevelopmentSeed::run);
        pools.openAll(databases.findByTenantState(TenantState.ACTIVE).stream().map(TenantConnection::of).toList());
    }
}
