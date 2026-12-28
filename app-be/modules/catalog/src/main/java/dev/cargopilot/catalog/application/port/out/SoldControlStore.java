package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.ProgramControl;
import dev.cargopilot.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface SoldControlStore extends RecordStore<ProgramControl, Long> {
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();

    List<ProgramControl> findByProgramCodeOrderBySortOrderAscIdAsc(String programCode);

    Optional<ProgramControl> findByCode(String code);
}
