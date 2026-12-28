package dev.cargopilot.catalog.application.service.audit;

import dev.cargopilot.catalog.application.dto.audit.LogLine;
import dev.cargopilot.catalog.application.mapper.AuditLogMapper;
import dev.cargopilot.catalog.application.port.in.AuditLogService;
import dev.cargopilot.catalog.application.port.out.AuditLogStore;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class AuditLogServiceImpl implements AuditLogService {
    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "id");

    private final AuditLogStore log;
    private final AuditLogMapper mapper;

    AuditLogServiceImpl(AuditLogStore log, AuditLogMapper mapper) {
        this.log = log;
        this.mapper = mapper;
    }

    @Override
    public PageResult<LogLine> list(PageQuery query, String tenant) {
        return PageResult.of(query, log.search(query.like(), TextCleaner.clean(tenant), query.toPageable(NEWEST_FIRST)), mapper::toLine);
    }
}
