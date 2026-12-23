package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Program;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProgramRepository extends JpaRepository<Program, Long> {
    List<Program> findByPermissionInOrderBySortOrder(Collection<String> permissions);
}
