package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.Program;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** The catalog's programs. Not called ProgramRepository: platform has one of that name for the menu. */
public interface SoldProgramRepository extends JpaRepository<Program, Long> {
    List<Program> findAllByOrderByName();

    List<Program> findByCodeIn(Collection<String> codes);
}
