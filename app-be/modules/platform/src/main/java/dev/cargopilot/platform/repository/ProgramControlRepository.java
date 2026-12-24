package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.ProgramControl;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProgramControlRepository extends JpaRepository<ProgramControl, Long> {
    List<ProgramControl> findAllByOrderBySortOrderAscIdAsc();

    List<ProgramControl> findByCodeInOrderBySortOrderAscIdAsc(Collection<String> codes);
}
