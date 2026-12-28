package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.TenantDatabase;
import dev.cargopilot.catalog.domain.model.TenantState;
import dev.cargopilot.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface TenantDatabaseStore extends RecordStore<TenantDatabase, Long> {
    Optional<TenantDatabase> findByTenantCode(String code);

    List<TenantDatabase> findByTenantState(TenantState state);
}
