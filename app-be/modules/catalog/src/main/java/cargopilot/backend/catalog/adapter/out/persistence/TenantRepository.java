package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.dto.customer.TenantCount;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantState;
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

interface TenantRepository extends JpaRepository<Tenant, Long>, TenantStore {
    @Override
    Optional<Tenant> findByCode(String code);

    @Override
    @EntityGraph(attributePaths = "customer")
    @Query("""
            select t from Tenant t
            where (t.code ilike :pattern escape '\\' or t.name ilike :pattern escape '\\')
              and (:state is null or t.state = :state) and (:customer is null or t.customer.code = :customer)""")
    Page<Tenant> search(String pattern, TenantState state, String customer, Pageable page);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Tenant t where t.code = :code")
    Optional<Tenant> findForUpdate(String code);

    @Override
    @Query("select t.customer.code from Tenant t where t.code = :code")
    Optional<String> findCustomerCode(String code);

    @Override
    List<Tenant> findByCustomerIdAndStateOrderByCode(Long customerId, TenantState state);

    @Override
    @Query("select new cargopilot.backend.catalog.application.dto.customer.TenantCount(t.customer.id, count(t)) from Tenant t where t.customer.id in :customers group by t.customer.id")
    List<TenantCount> countByCustomer(Collection<Long> customers);
}
