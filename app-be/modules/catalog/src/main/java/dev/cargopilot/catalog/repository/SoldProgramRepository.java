package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.dto.PackageUses;
import dev.cargopilot.catalog.entity.Program;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** The catalog's programs. Not called ProgramRepository: platform has one of that name for the menu. */
public interface SoldProgramRepository extends JpaRepository<Program, Long> {
    List<Program> findAllByOrderByNameEn();

    List<Program> findByCodeInAndSoldTrue(Collection<String> codes);

    Optional<Program> findByCode(String code);

    /** No row for a program that no package has. */
    @Query("select new dev.cargopilot.catalog.dto.PackageUses(g.code, count(p)) from SubscriptionPackage p join p.programs g group by g.code")
    List<PackageUses> countPackages();
}
