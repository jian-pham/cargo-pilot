package cargopilot.backend.catalog.adapter.out.persistence;

/** The catalog could not be opened or migrated at the start. Without it no company is known, so nothing can run. */
class CatalogUnusableException extends RuntimeException {
    CatalogUnusableException(Throwable cause) {
        super("the catalog database cannot be opened or migrated", cause);
    }
}
