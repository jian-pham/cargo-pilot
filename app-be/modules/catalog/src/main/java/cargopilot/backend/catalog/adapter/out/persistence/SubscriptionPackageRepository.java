package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.SubscriptionPackageStore;
import cargopilot.backend.catalog.domain.model.SubscriptionPackage;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface SubscriptionPackageRepository extends JpaRepository<SubscriptionPackage, Long>, SubscriptionPackageStore {
    @Override
    Optional<SubscriptionPackage> findByCode(String code);

    @Override
    boolean existsByProgramsCode(String program);

    @Override
    @Query("select p.code from SubscriptionPackage p where p.code in :codes")
    List<String> findCodes(Collection<String> codes);

    @Override
    @Query("select p from SubscriptionPackage p where p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\'")
    Page<SubscriptionPackage> search(String pattern, Pageable page);
}
