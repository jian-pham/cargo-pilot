package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.StartingRoleStore;
import cargopilot.backend.catalog.domain.model.StartingRole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface StartingRoleRepository extends JpaRepository<StartingRole, Long>, StartingRoleStore {
    @Override
    List<StartingRole> findAllByOrderById();

    @Override
    Optional<StartingRole> findByCode(String code);
}
