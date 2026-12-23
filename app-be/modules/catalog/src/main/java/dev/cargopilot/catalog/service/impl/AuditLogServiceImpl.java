package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.dto.LogLine;
import dev.cargopilot.catalog.mapper.AuditLogMapper;
import dev.cargopilot.catalog.repository.AuditLogRepository;
import dev.cargopilot.catalog.service.AuditLogService;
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

    private final AuditLogRepository log;
    private final AuditLogMapper mapper;

    AuditLogServiceImpl(AuditLogRepository log, AuditLogMapper mapper) {
        this.log = log;
        this.mapper = mapper;
    }

    @Override
    public PageResult<LogLine> list(PageQuery query, String tenant) {
        return PageResult.of(query, log.search(query.like(), TextCleaner.clean(tenant), query.toPageable(NEWEST_FIRST)), mapper::toLine);
    }
}
