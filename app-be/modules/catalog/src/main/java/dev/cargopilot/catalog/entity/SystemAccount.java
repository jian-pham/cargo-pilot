package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

/** A system administrator. Not a user of any company. Nobody can sign in with one yet. */
@Entity
@Table(schema = "catalog")
public class SystemAccount extends BaseEntity {
    private String loginId;
    private String passwordHash;
    private String displayName;
    private boolean active = true;
    private int failedLogins;
    private Instant lockedUntil;

    protected SystemAccount() {}

    public String getLoginId() {
        return loginId;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public boolean isActive() {
        return active;
    }

    public int getFailedLogins() {
        return failedLogins;
    }

    public Instant getLockedUntil() {
        return lockedUntil;
    }
}
