package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.AuditLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findByTenantCodeOrderById(String tenantCode);
}
