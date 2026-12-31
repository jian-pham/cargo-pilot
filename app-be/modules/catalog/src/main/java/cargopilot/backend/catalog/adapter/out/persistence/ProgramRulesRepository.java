package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.ProgramRulesStore;
import cargopilot.backend.catalog.domain.model.ProgramRules;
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
