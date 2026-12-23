package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.dto.TenantCount;
import dev.cargopilot.catalog.entity.Tenant;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface TenantRepository extends JpaRepository<Tenant, Long> {
    Optional<Tenant> findByCode(String code);

    /** {@code pattern} comes from PageQuery.like(). A null {@code state} or {@code customer} does not filter. */
    @EntityGraph(attributePaths = "customer")
    @Query("""
            select t from Tenant t
            where (t.code ilike :pattern escape '\\' or t.name ilike :pattern escape '\\')
              and (:state is null or t.state = :state) and (:customer is null or t.customer.code = :customer)""")
    Page<Tenant> search(String pattern, TenantState state, String customer, Pageable page);

    /** Alone with the company's subscriptions until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Tenant t where t.code = :code")
    Optional<Tenant> findForUpdate(String code);

    @Query("select t.customer.code from Tenant t where t.code = :code")
    Optional<String> findCustomerCode(String code);

    List<Tenant> findByCustomerIdAndStateOrderByCode(Long customerId, TenantState state);

    @Query("select new dev.cargopilot.catalog.dto.TenantCount(t.customer.id, count(t)) from Tenant t where t.customer.id in :customers group by t.customer.id")
    List<TenantCount> countByCustomer(Collection<Long> customers);
}
