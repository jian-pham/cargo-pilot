package dev.cargopilot.catalog.constant;

/** Names for work in the catalog's own database. */
public final class CatalogDatabase {
    /** For @Transactional: without a name it would open the database of a company. */
    public static final String TRANSACTIONS = "catalogTransactionManager";

    private CatalogDatabase() {}
}
