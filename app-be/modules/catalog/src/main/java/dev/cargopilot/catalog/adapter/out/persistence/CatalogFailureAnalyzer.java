package dev.cargopilot.catalog.adapter.out.persistence;

import dev.cargopilot.catalog.adapter.out.tenantdb.ProductDifference;
import org.springframework.boot.diagnostics.AbstractFailureAnalyzer;
import org.springframework.boot.diagnostics.FailureAnalysis;
import org.springframework.core.NestedExceptionUtils;

/** Says at the end of the log what to do, instead of leaving it inside a long chain of bean failures. */
public class CatalogFailureAnalyzer extends AbstractFailureAnalyzer<CatalogUnusableException> {
    @Override
    public FailureAnalysis analyze(Throwable failure) {
        var differs = findCause(failure, ProductDifference.class);
        return differs == null ? super.analyze(failure) : new FailureAnalysis(differs.getMessage(),
                "Add what is missing in a new migration, of platform or of the catalog: a program or a button belongs in both.", differs);
    }

    @Override
    protected FailureAnalysis analyze(Throwable root, CatalogUnusableException failure) {
        return new FailureAnalysis("The catalog database (CATALOG_DB_URL) cannot be opened or migrated: "
                + NestedExceptionUtils.getMostSpecificCause(failure).getMessage(),
                "Check that it runs and that CATALOG_DB_USER may open it. A development volume made before the catalog existed "
                + "lacks it: app-document/06-operations/README.md says how to add it and keep the data.", failure);
    }
}
