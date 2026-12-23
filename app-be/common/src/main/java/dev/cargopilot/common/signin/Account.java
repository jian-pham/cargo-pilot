package dev.cargopilot.common.signin;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.MappedSuperclass;
import java.time.Instant;
import org.hibernate.annotations.Formula;

/**
 * Somebody who signs in with a password. Failure count and lock have no setters: AccountRepository changes them in one
 * statement, so none is lost. Change anything else only on an account read with a lock. What only this package needs is
 * protected and not private to it: the proxies of Hibernate live in the package of the entity and would answer null.
 */
@MappedSuperclass
public abstract class Account extends BaseEntity {
    private String loginId;
    /** Null until the first link was used. Then nobody can sign in. */
    private String passwordHash;
    private String displayName;
    private boolean active = true;
    private int failedLogins;
    private Instant lockedUntil;
    /** The one link that may choose a password now, or null. */
    private String linkHash;
    private Instant linkExpiresAt;

    /** Judged by the database, whose clock also set the lock. */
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
