package cargopilot.backend.catalog.adapter.out.tenantdb;

import cargopilot.backend.common.tenancy.TenantContext;
import java.util.Optional;

/** The database that each thread prepares and that nobody else may reach yet. */
class PreparedDatabase {
    private record Preparing(String tenant, TenantPool pool) {}

    private final ThreadLocal<Preparing> preparing = new ThreadLocal<>();

    /** Empty unless this thread prepares the database of this company. */
    Optional<TenantPool> of(String tenant) {
        return Optional.ofNullable(preparing.get()).filter(mine -> mine.tenant().equals(tenant)).map(Preparing::pool);
    }

    /** Runs in this database, for this company, before anybody else can reach it. */
    void workIn(String tenant, TenantPool pool, Runnable work) {
        preparing.set(new Preparing(tenant, pool));
        try {
            TenantContext.call(tenant, () -> {
                work.run();
                return null;
            });
        } finally {
            preparing.remove();
        }
    }
}
