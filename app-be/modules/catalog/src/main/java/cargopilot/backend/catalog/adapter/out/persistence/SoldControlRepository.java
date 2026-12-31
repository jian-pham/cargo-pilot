package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.SoldControlStore;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** The catalog's list of buttons. Not called ProgramControlRepository: platform has one of that name. */
interface SoldControlRepository extends JpaRepository<ProgramControl, Long>, SoldControlStore {
    @Override
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();

    @Override
    List<ProgramControl> findByProgramCodeOrderBySortOrderAscIdAsc(String programCode);

    @Override
    Optional<ProgramControl> findByCode(String code);
}
