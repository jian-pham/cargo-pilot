package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.Subscription;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    /** The newest first. */
    @EntityGraph(attributePaths = "subscribed")
    List<Subscription> findByTenantIdOrderByStartsOnDesc(Long tenantId);

    @EntityGraph(attributePaths = {"tenant", "subscribed", "subscribed.programs"})
    @Query("select s from Subscription s")
    List<Subscription> findAllWithPrograms();

    /** Those that touch the period. "Today" is another date for another company, so the caller looks at each one's clock. */
    @EntityGraph(attributePaths = {"tenant", "subscribed"})
    @Query("select s from Subscription s where s.tenant.id in :tenants and s.startsOn <= :to and (s.endsOn is null or s.endsOn >= :from)")
    List<Subscription> findOfTenants(Collection<Long> tenants, LocalDate from, LocalDate to);

    @EntityGraph(attributePaths = {"tenant", "subscribed"})
    @Query("select s from Subscription s where s.subscribed.id in :packages and s.startsOn <= :to and (s.endsOn is null or s.endsOn >= :from)")
    List<Subscription> findOfPackages(Collection<Long> packages, LocalDate from, LocalDate to);
}
