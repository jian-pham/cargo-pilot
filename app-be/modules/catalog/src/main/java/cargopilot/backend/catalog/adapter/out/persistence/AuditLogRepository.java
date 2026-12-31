package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.AuditLogStore;
import cargopilot.backend.catalog.domain.model.AuditLog;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface AuditLogRepository extends JpaRepository<AuditLog, Long>, AuditLogStore {
    @Override
    List<AuditLog> findByTenantCodeOrderById(String tenantCode);

    @Override
    @Query("""
            select a from AuditLog a
            where (:tenant is null or a.tenantCode = :tenant)
              and (a.createdBy ilike :pattern escape '\\' or a.tenantCode ilike :pattern escape '\\'
                or a.beforeValue ilike :pattern escape '\\' or a.afterValue ilike :pattern escape '\\')""")
    Page<AuditLog> search(String pattern, String tenant, Pageable page);
}
