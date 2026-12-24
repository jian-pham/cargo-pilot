package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.signin.Account;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A system administrator. Not a user of any company. */
@Entity
@Table(schema = "catalog")
public class SystemAccount extends Account {
    /** JSON, or null. Written by SystemAccountRepository.keepShortcuts alone: choosing keys is no new version of the account. */
    @Column(insertable = false, updatable = false)
    private String shortcuts;

    protected SystemAccount() {}

    /** Without a password: a link lets its owner choose one. */
    public SystemAccount(String loginId, String displayName) {
        super(loginId, displayName);
    }

    public void change(String displayName, boolean active) {
        rename(displayName);
        setActive(active);
    }

    public String getShortcuts() {
        return shortcuts;
    }
}
