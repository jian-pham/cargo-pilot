package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.StartingRole;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface StartingRoleStore extends RecordStore<StartingRole, Long> {
    List<StartingRole> findAllByOrderById();

    Optional<StartingRole> findByCode(String code);
}
