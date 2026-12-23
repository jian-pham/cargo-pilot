package dev.cargopilot.platform.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.Formula;

/** Failure count and lock have no setters: AppUserRepository changes them in one statement, so none is lost. */
@Entity
@Table(schema = "platform")
public class AppUser extends BaseEntity {
    private String loginId;
    private String passwordHash;
    private String displayName;
    private String roleCode;
    private String officeCode;
    private boolean active;
    private int failedLogins;
    private Instant lockedUntil;

    /** Judged by the database, whose clock also set the lock. */
    @Formula("(locked_until is not null and locked_until > now())")
    private boolean locked;

    public String getLoginId() {
        return loginId;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getRoleCode() {
        return roleCode;
    }

    public String getOfficeCode() {
        return officeCode;
    }

    public boolean isActive() {
        return active;
    }

    public boolean isLocked() {
        return locked;
    }
}
