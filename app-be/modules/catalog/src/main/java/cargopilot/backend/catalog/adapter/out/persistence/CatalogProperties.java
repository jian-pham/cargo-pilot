package cargopilot.backend.catalog.adapter.out.persistence;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** The catalog's own connection: the one that cannot be stored in the catalog. */
@ConfigurationProperties("cargopilot.catalog.datasource")
record CatalogProperties(String url, String username, String password) {
    CatalogProperties {
        require(url, "CATALOG_DB_URL");
        require(username, "CATALOG_DB_USER");
        require(password, "CATALOG_DB_PASSWORD");
    }

    private static void require(String value, String variable) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(variable + " must be set");
        }
    }

    @Override
    public String toString() {
        return "the catalog database";
    }
}
