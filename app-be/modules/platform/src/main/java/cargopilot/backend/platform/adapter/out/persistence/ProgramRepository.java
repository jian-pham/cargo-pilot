package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.ProgramStore;
import cargopilot.backend.platform.domain.model.Program;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface ProgramRepository extends JpaRepository<Program, Long>, ProgramStore {
    @Override
    boolean existsByCode(String code);

    @Override
    @Query("""
            select p from Program p join fetch p.menuGroup g join fetch g.menuArea a
            where p.permission in :permissions or (:unbuilt = true and p.permission is null)
            order by a.sortOrder, a.id, g.sortOrder, g.id, p.sortOrder""")
    List<Program> findMenu(Collection<String> permissions, boolean unbuilt);
}
