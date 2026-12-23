package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.entity.AuditLog;
import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.repository.AuditLogRepository;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Writes what a system administrator did, in the transaction that does it. The base entity records who and when. */
@Component
class AuditTrail {
    /** The key id stands for the password: it is enough to see that the password was entered again. */
    record Connection(String host, int port, String databaseName, String username, String keyId, int poolSize) {
        static Connection of(TenantDatabase d) {
            return new Connection(d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
        }
    }

    record State(String state, String reason) {
        static State of(Tenant tenant) {
            return new State(tenant.getState().name(), tenant.getStateReason());
        }
    }

    record Administrator(String loginId, String displayName, boolean active) {
        static Administrator of(SystemAccount account) {
            return new Administrator(account.getLoginId(), account.getDisplayName(), account.isActive());
        }
    }

    record FirstAdministrator(String loginId) {}

    private final AuditLogRepository log;
    private final JsonMapper json;

    AuditTrail(AuditLogRepository log, JsonMapper json) {
        this.log = log;
        this.json = json;
    }

    void add(AuditAction action, String tenant, Object before, Object after) {
        log.save(new AuditLog(action, tenant, text(before), text(after)));
    }

    private String text(Object value) {
        return value == null ? null : json.writeValueAsString(value);
    }
}
