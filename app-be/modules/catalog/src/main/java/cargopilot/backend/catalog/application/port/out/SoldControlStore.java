package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface SoldControlStore extends RecordStore<ProgramControl, Long> {
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();

    List<ProgramControl> findByProgramCodeOrderBySortOrderAscIdAsc(String programCode);

    Optional<ProgramControl> findByCode(String code);
}
