package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.ProgramControl;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProgramControlRepository extends JpaRepository<ProgramControl, Long> {
    /** In the order of the menu. What has no screen yet comes last. */
    @Query("""
            select c from ProgramControl c left join Program p on p.code = c.programCode left join p.menuGroup g left join g.menuArea a
            order by a.sortOrder nulls last, a.id, g.sortOrder, g.id, p.sortOrder, c.sortOrder, c.id""")
    List<ProgramControl> findAllInOrder();

    List<ProgramControl> findByCodeInOrderBySortOrderAscIdAsc(Collection<String> codes);
}
