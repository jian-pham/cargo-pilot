package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.platform.domain.model.ProgramControl;
import java.util.List;

public interface ProgramControlStore extends RecordStore<ProgramControl, Long> {
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();
}
