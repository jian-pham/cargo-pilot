package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.StartingRole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StartingRoleRepository extends JpaRepository<StartingRole, Long> {
    List<StartingRole> findAllByOrderById();

    Optional<StartingRole> findByCode(String code);
}
