package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.SubscriptionPackage;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SubscriptionPackageRepository extends JpaRepository<SubscriptionPackage, Long> {
    Optional<SubscriptionPackage> findByCode(String code);

    boolean existsByProgramsCode(String program);

    @Query("select p.code from SubscriptionPackage p where p.code in :codes")
    List<String> findCodes(Collection<String> codes);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    @Query("select p from SubscriptionPackage p where p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\'")
    Page<SubscriptionPackage> search(String pattern, Pageable page);
}
