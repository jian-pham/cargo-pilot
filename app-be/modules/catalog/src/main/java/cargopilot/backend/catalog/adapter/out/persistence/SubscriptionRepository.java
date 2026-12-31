package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.domain.model.Subscription;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface SubscriptionRepository extends JpaRepository<Subscription, Long>, SubscriptionStore {
    @Override
    @EntityGraph(attributePaths = "subscribed")
    List<Subscription> findByTenantIdOrderByStartsOnDesc(Long tenantId);

    @Override
    @EntityGraph(attributePaths = {"tenant", "subscribed", "subscribed.programs"})
    @Query("select s from Subscription s")
    List<Subscription> findAllWithPrograms();

    @Override
    @EntityGraph(attributePaths = {"tenant", "subscribed"})
    @Query("select s from Subscription s where s.tenant.id in :tenants and s.startsOn <= :to and (s.endsOn is null or s.endsOn >= :from)")
    List<Subscription> findOfTenants(Collection<Long> tenants, LocalDate from, LocalDate to);

    @Override
    @EntityGraph(attributePaths = {"tenant", "subscribed"})
    @Query("select s from Subscription s where s.subscribed.id in :packages and s.startsOn <= :to and (s.endsOn is null or s.endsOn >= :from)")
    List<Subscription> findOfPackages(Collection<Long> packages, LocalDate from, LocalDate to);
}
