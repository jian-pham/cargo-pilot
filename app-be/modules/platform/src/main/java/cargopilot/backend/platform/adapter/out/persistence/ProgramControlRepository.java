package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.ProgramControlStore;
import cargopilot.backend.platform.domain.model.ProgramControl;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProgramControlRepository extends JpaRepository<ProgramControl, Long>, ProgramControlStore {
    @Override
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();
}
