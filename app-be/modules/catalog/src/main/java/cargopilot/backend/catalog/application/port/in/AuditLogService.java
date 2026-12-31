package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.audit.LogLine;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;

/** Reads what system administrators did. */
public interface AuditLogService {
    /** The newest first. @param tenant the code of one company, or null for everything */
    PageResult<LogLine> list(PageQuery query, String tenant);
}
