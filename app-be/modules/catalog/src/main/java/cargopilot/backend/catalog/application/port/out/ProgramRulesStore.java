package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.ProgramRules;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface ProgramRulesStore extends RecordStore<ProgramRules, Long> {
    /** Those that count. */
    Optional<ProgramRules> findFirstByProgramIdOrderByNumberDesc(Long programId);

    List<ProgramRules> findByProgramIdOrderByNumber(Long programId);

    /** Those that count, of every program. */
    List<ProgramRules> findLatest();
}
