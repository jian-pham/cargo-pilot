package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.ProgramRules;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProgramRulesRepository extends JpaRepository<ProgramRules, Long> {
    /** Those that count. */
    Optional<ProgramRules> findFirstByProgramIdOrderByNumberDesc(Long programId);

    List<ProgramRules> findByProgramIdOrderByNumber(Long programId);

    /** Those that count, of every program. */
    @Query("select r from ProgramRules r where r.number = (select max(o.number) from ProgramRules o where o.programId = r.programId)")
    List<ProgramRules> findLatest();
}
