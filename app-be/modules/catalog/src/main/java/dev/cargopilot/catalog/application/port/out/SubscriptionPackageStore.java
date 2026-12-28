package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.SubscriptionPackage;
import dev.cargopilot.common.persistence.RecordStore;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface SubscriptionPackageStore extends RecordStore<SubscriptionPackage, Long> {
    Optional<SubscriptionPackage> findByCode(String code);

    boolean existsByProgramsCode(String program);

    List<String> findCodes(Collection<String> codes);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    Page<SubscriptionPackage> search(String pattern, Pageable page);
}
