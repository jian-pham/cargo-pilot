package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

/** One change by a system administrator. The base columns say who and when. */
@Entity
@Table(schema = "catalog")
@Immutable
public class AuditLog extends BaseEntity {
    private String action;
    private String tenantCode;
    private String beforeValue;
    private String afterValue;

    protected AuditLog() {}

    public AuditLog(String action, String tenantCode, String beforeValue, String afterValue) {
        this.action = action;
        this.tenantCode = tenantCode;
        this.beforeValue = beforeValue;
        this.afterValue = afterValue;
    }

    public String getAction() {
        return action;
    }

    public String getTenantCode() {
        return tenantCode;
    }

    public String getBeforeValue() {
        return beforeValue;
    }

    public String getAfterValue() {
        return afterValue;
    }
}
