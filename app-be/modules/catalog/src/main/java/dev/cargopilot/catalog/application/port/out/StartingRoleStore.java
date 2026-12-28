package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.StartingRole;
import dev.cargopilot.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface StartingRoleStore extends RecordStore<StartingRole, Long> {
    List<StartingRole> findAllByOrderById();

    Optional<StartingRole> findByCode(String code);
}
