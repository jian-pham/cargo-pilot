package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.ProgramControl;
import java.util.List;

public interface ProgramControlStore extends RecordStore<ProgramControl, Long> {
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();
}
