package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.application.dto.customer.TenantCount;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TenantStore extends RecordStore<Tenant, Long> {
    Optional<Tenant> findByCode(String code);

    /** {@code pattern} comes from PageQuery.like(). A null {@code state} or {@code customer} does not filter. */
    Page<Tenant> search(String pattern, TenantState state, String customer, Pageable page);

    /** Alone with the company's subscriptions until the transaction ends. */
    Optional<Tenant> findForUpdate(String code);

    Optional<String> findCustomerCode(String code);

    List<Tenant> findByCustomerIdAndStateOrderByCode(Long customerId, TenantState state);

    List<TenantCount> countByCustomer(Collection<Long> customers);
}
