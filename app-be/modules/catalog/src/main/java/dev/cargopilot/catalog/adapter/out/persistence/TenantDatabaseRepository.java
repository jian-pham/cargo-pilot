package dev.cargopilot.catalog.adapter.out.persistence;

import dev.cargopilot.catalog.application.port.out.TenantDatabaseStore;
import dev.cargopilot.catalog.domain.model.TenantDatabase;
import dev.cargopilot.catalog.domain.model.TenantState;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

interface TenantDatabaseRepository extends JpaRepository<TenantDatabase, Long>, TenantDatabaseStore {
    @Override
    @EntityGraph(attributePaths = "tenant")
    Optional<TenantDatabase> findByTenantCode(String code);

    @Override
    @EntityGraph(attributePaths = "tenant")
    List<TenantDatabase> findByTenantState(TenantState state);
}
