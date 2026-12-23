package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.LogLine;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;

/** Reads what system administrators did. */
public interface AuditLogService {
    /** The newest first. @param tenant the code of one company, or null for everything */
    PageResult<LogLine> list(PageQuery query, String tenant);
}
