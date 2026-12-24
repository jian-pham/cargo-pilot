package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.ProgramControl;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** The catalog's list of buttons. Not called ProgramControlRepository: platform has one of that name. */
public interface SoldControlRepository extends JpaRepository<ProgramControl, Long> {
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();

    List<ProgramControl> findByProgramCodeOrderBySortOrderAscIdAsc(String programCode);

    Optional<ProgramControl> findByCode(String code);
}
