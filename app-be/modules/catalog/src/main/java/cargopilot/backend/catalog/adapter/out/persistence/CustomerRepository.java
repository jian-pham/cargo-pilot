package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.CustomerStore;
import cargopilot.backend.catalog.domain.model.Customer;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface CustomerRepository extends JpaRepository<Customer, Long>, CustomerStore {
    @Override
    @Query("select c from Customer c where c.code ilike :pattern escape '\\' or c.name ilike :pattern escape '\\'")
    Page<Customer> search(String pattern, Pageable page);

    @Override
    @Query("select c.code from Customer c where c.code in :codes")
    List<String> findCodes(Collection<String> codes);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Customer c where c.id = :id")
    Optional<Customer> findForUpdate(Long id);

    @Override
    @Lock(LockModeType.PESSIMISTIC_READ)
    @Query("select c from Customer c where c.code = :code")
    Optional<Customer> findForShare(String code);
}
