package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.ProgramRules;
import dev.cargopilot.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface ProgramRulesStore extends RecordStore<ProgramRules, Long> {
    /** Those that count. */
    Optional<ProgramRules> findFirstByProgramIdOrderByNumberDesc(Long programId);

    List<ProgramRules> findByProgramIdOrderByNumber(Long programId);

    /** Those that count, of every program. */
    List<ProgramRules> findLatest();
}
