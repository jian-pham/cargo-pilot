package dev.cargopilot.catalog.adapter.in.web;

import dev.cargopilot.catalog.application.dto.audit.LogLine;
import dev.cargopilot.catalog.application.port.in.AuditLogService;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.web.Envelope;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/log")
class AuditLogController {
    private final AuditLogService log;

    AuditLogController(AuditLogService log) {
        this.log = log;
    }

    @GetMapping
    public Envelope<List<LogLine>> list(@Valid PageQuery query, @RequestParam(required = false) String tenant) {
        return Envelope.page(log.list(query, tenant));
    }
}
