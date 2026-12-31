package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.TenantDatabase;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface TenantDatabaseStore extends RecordStore<TenantDatabase, Long> {
    Optional<TenantDatabase> findByTenantCode(String code);

    List<TenantDatabase> findByTenantState(TenantState state);
}
