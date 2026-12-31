package cargopilot.backend.catalog.config;

import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/** For work in the catalog's own database. */
public final class CatalogDatabase {
    /** For @Transactional: without a name it would open the database of a company. */
    public static final String TRANSACTIONS = "catalogTransactionManager";

    private CatalogDatabase() {}

    /** Never joins the transaction that is there already. */
    public static TransactionTemplate alwaysItsOwn(PlatformTransactionManager transactions) {
        var own = new TransactionTemplate(transactions);
        own.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return own;
    }
}
