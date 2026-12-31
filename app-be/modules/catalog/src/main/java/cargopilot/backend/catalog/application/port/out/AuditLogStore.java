package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.AuditLog;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AuditLogStore extends RecordStore<AuditLog, Long> {
    List<AuditLog> findByTenantCodeOrderById(String tenantCode);

    /** {@code pattern} comes from PageQuery.like(). It looks at who, and at the values. A null {@code tenant} does not filter. */
    Page<AuditLog> search(String pattern, String tenant, Pageable page);
}
