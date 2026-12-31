package cargopilot.backend.catalog.adapter.in.startup;

import cargopilot.backend.catalog.application.port.in.CatalogStartService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;

/** Opens the active companies when all beans exist, and before the first request or scheduled job. */
@Component
class CatalogStartup implements SmartInitializingSingleton {
    private final ObjectProvider<DevelopmentSeed> seed;
    private final CatalogStartService catalog;

    CatalogStartup(ObjectProvider<DevelopmentSeed> seed, CatalogStartService catalog) {
        this.seed = seed;
        this.catalog = catalog;
    }

    @Override
    public void afterSingletonsInstantiated() {
        seed.ifAvailable(DevelopmentSeed::run);
        catalog.start();
    }
}
