package dev.cargopilot.common.signin;

import dev.cargopilot.common.history.NotInHistory;
import dev.cargopilot.common.history.RecordCode;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.signin.port.AccountStore;
import jakarta.persistence.MappedSuperclass;
import java.time.Instant;
import org.hibernate.annotations.Formula;

/**
 * Somebody who signs in with a password. Failure count and lock have no setters: AccountStore changes them in one
 * statement, so none is lost. Change anything else only on an account read with a lock. What only this package needs is
 * protected and not private to it: the proxies of Hibernate live in the package of the entity and would answer null.
 */
@MappedSuperclass
public abstract class Account extends BaseEntity {
    @RecordCode
    private String loginId;
    /** Null until the first link was used. Then nobody can sign in. */
    @NotInHistory
    private String passwordHash;
    private String displayName;
    private boolean active = true;
    @NotInHistory
    private int failedLogins;
    @NotInHistory
    private Instant lockedUntil;
    /** The one link that may choose a password now, or null. */
    @NotInHistory
    private String linkHash;
    @NotInHistory
    private Instant linkExpiresAt;

    /** Judged by the database, whose clock also set the lock. */
    @NotInHistory
    @Formula("(locked_until is not null and locked_until > now())")
    private boolean locked;

    protected Account() {}

    protected Account(String loginId, String displayName) {
        this.loginId = loginId;
        this.displayName = displayName;
    }

    /** Replaces the link before it. The password stays until the link is used, so making one locks nobody out. */
    protected void expectPassword(String linkHash, Instant until) {
        this.linkHash = linkHash;
        this.linkExpiresAt = until;
    }

    /** Spends the link, and lifts a lock that wrong passwords caused. */
    protected void choosePassword(String passwordHash) {
        this.passwordHash = passwordHash;
        failedLogins = 0;
        lockedUntil = null;
        linkHash = null;
        linkExpiresAt = null;
    }

    protected void rename(String displayName) {
        this.displayName = displayName;
    }

    protected void setActive(boolean active) {
        this.active = active;
    }

    public String getLoginId() {
        return loginId;
    }

    protected String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    /** Null for somebody who has none, such as a system administrator. */
    public String getOfficeCode() {
        return null;
    }

    public boolean isActive() {
        return active;
    }

    protected boolean isLocked() {
        return locked;
    }

    protected Instant getLinkExpiresAt() {
        return linkExpiresAt;
    }
}
