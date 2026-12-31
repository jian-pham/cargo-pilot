package cargopilot.backend.catalog.application.port.in;

/** What has to happen before the first request or scheduled job. */
public interface CatalogStartService {
    /**
     * Reads the catalog and opens the active companies.
     *
     * @throws cargopilot.backend.catalog.domain.error.ProductDifference when databases were opened and none has the programs of the catalog
     */
    void start();
}
