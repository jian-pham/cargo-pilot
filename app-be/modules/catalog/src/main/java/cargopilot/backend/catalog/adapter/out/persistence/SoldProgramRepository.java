package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.dto.subscription.PackageUses;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.domain.model.Program;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/** The catalog's programs. Not called ProgramRepository: platform has one of that name for the menu. */
interface SoldProgramRepository extends JpaRepository<Program, Long>, SoldProgramStore {
    @Override
    List<Program> findAllByOrderByName();

    @Override
    List<Program> findByCodeInAndSoldTrue(Collection<String> codes);

    @Override
    Optional<Program> findByCode(String code);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Program p where p.code = :code")
    Optional<Program> findForUpdate(String code);

    @Override
    @Query("select new cargopilot.backend.catalog.application.dto.subscription.PackageUses(g.code, count(p)) from SubscriptionPackage p join p.programs g group by g.code")
    List<PackageUses> countPackages();
}
