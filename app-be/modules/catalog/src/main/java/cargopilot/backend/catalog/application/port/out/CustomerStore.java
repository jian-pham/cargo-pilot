package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.Customer;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface CustomerStore extends RecordStore<Customer, Long> {
    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    Page<Customer> search(String pattern, Pageable page);

    List<String> findCodes(Collection<String> codes);

    /** Alone with the customer until the transaction ends. */
    Optional<Customer> findForUpdate(Long id);

    /** The state stays as it is read until the transaction ends. Several may hold this at once. */
    Optional<Customer> findForShare(String code);
}
