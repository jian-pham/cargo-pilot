package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.AuditLog;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findByTenantCodeOrderById(String tenantCode);

    /** {@code pattern} comes from PageQuery.like(). It looks at who, and at the values. A null {@code tenant} does not filter. */
    @Query("""
            select a from AuditLog a
            where (:tenant is null or a.tenantCode = :tenant)
              and (a.createdBy ilike :pattern escape '\\' or a.tenantCode ilike :pattern escape '\\'
                or a.beforeValue ilike :pattern escape '\\' or a.afterValue ilike :pattern escape '\\')""")
    Page<AuditLog> search(String pattern, String tenant, Pageable page);
}
