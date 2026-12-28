package dev.cargopilot.catalog.application.service.audit;

import dev.cargopilot.catalog.application.port.out.AuditLogStore;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.AuditLog;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * Writes what a system administrator did, in the transaction that does it. The base entity records who and when. The
 * values are flat, each a text, a number or a boolean, so that any screen can show them. None is ever a password.
 * Each topic has them as a record of its own, whose name ends with "Facts".
 */
@Component
public class AuditTrail {
    private final AuditLogStore log;
    private final JsonMapper json;

    AuditTrail(AuditLogStore log, JsonMapper json) {
        this.log = log;
        this.json = json;
    }

    /** @param tenant null when no registered company is concerned */
    public void add(AuditAction action, String tenant, Object before, Object after) {
        log.save(new AuditLog(action, tenant, text(before), text(after)));
    }

    private String text(Object value) {
        return value == null ? null : json.writeValueAsString(value);
    }
}
