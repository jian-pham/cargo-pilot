package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.Subscription;
import dev.cargopilot.common.persistence.RecordStore;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface SubscriptionStore extends RecordStore<Subscription, Long> {
    /** The newest first. */
    List<Subscription> findByTenantIdOrderByStartsOnDesc(Long tenantId);

    List<Subscription> findAllWithPrograms();

    /** Those that touch the period. "Today" is another date for another company, so the caller looks at each one's clock. */
    List<Subscription> findOfTenants(Collection<Long> tenants, LocalDate from, LocalDate to);

    List<Subscription> findOfPackages(Collection<Long> packages, LocalDate from, LocalDate to);
}
