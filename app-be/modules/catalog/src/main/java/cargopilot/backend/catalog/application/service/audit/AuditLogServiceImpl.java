package cargopilot.backend.catalog.application.service.audit;

import cargopilot.backend.catalog.application.dto.audit.LogLine;
import cargopilot.backend.catalog.application.mapper.AuditLogMapper;
import cargopilot.backend.catalog.application.port.in.AuditLogService;
import cargopilot.backend.catalog.application.port.out.AuditLogStore;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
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
