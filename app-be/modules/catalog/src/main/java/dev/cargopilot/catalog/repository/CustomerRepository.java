package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.Customer;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    @Query("select c from Customer c where c.code ilike :pattern escape '\\' or c.name ilike :pattern escape '\\'")
    Page<Customer> search(String pattern, Pageable page);

    @Query("select c.code from Customer c where c.code in :codes")
    List<String> findCodes(Collection<String> codes);

    /** Alone with the customer until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Customer c where c.id = :id")
    Optional<Customer> findForUpdate(Long id);

    /** The state stays as it is read until the transaction ends. Several may hold this at once. */
    @Lock(LockModeType.PESSIMISTIC_READ)
    @Query("select c from Customer c where c.code = :code")
    Optional<Customer> findForShare(String code);
}
