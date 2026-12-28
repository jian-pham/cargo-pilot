package dev.cargopilot.catalog.adapter.out.persistence;

import dev.cargopilot.catalog.application.port.out.ProgramRulesStore;
import dev.cargopilot.catalog.domain.model.ProgramRules;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface ProgramRulesRepository extends JpaRepository<ProgramRules, Long>, ProgramRulesStore {
    @Override
    Optional<ProgramRules> findFirstByProgramIdOrderByNumberDesc(Long programId);

    @Override
    List<ProgramRules> findByProgramIdOrderByNumber(Long programId);

    @Override
    @Query("select r from ProgramRules r where r.number = (select max(o.number) from ProgramRules o where o.programId = r.programId)")
    List<ProgramRules> findLatest();
}
