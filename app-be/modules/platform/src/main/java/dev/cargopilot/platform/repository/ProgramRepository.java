package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Program;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProgramRepository extends JpaRepository<Program, Long> {
    boolean existsByCode(String code);

    List<Program> findByCodeInOrderByCode(Collection<String> codes);

    /**
     * In the order of the menu, so the screens of one group stand together.
     *
     * @param unbuilt also those that are not built, which have no permission
     */
    @Query("""
            select p from Program p join fetch p.menuGroup g join fetch g.menuArea a
            where p.permission in :permissions or (:unbuilt = true and p.permission is null)
            order by a.sortOrder, a.id, g.sortOrder, g.id, p.sortOrder""")
    List<Program> findMenu(Collection<String> permissions, boolean unbuilt);
}
