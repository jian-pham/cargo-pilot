package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.platform.application.port.out.ProgramControlStore;
import dev.cargopilot.platform.domain.model.ProgramControl;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProgramControlRepository extends JpaRepository<ProgramControl, Long>, ProgramControlStore {
    @Override
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();
}
