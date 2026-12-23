package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.constant.TenantState;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TenantDatabaseRepository extends JpaRepository<TenantDatabase, Long> {
    @EntityGraph(attributePaths = "tenant")
    Optional<TenantDatabase> findByTenantCode(String code);

    @EntityGraph(attributePaths = "tenant")
    List<TenantDatabase> findByTenantState(TenantState state);
}
