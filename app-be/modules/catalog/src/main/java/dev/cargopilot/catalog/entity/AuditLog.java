package dev.cargopilot.catalog.entity;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

/** One change by a system administrator. The base columns say who and when. */
@Entity
@Table(schema = "catalog")
@Immutable
public class AuditLog extends BaseEntity {
    @Enumerated(EnumType.STRING)
    private AuditAction action;

    private String tenantCode;
    private String beforeValue;
    private String afterValue;

    protected AuditLog() {}

    public AuditLog(AuditAction action, String tenantCode, String beforeValue, String afterValue) {
        this.action = action;
        this.tenantCode = tenantCode;
        this.beforeValue = beforeValue;
        this.afterValue = afterValue;
    }

    public AuditAction getAction() {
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
