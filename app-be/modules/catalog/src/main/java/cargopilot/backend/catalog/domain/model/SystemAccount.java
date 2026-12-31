package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.signin.Account;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A system administrator. Not a user of any company. */
@Entity
@Table(schema = "catalog")
public class SystemAccount extends Account {
    protected SystemAccount() {}

    /** Without a password: a link lets its owner choose one. */
    public SystemAccount(String loginId, String displayName) {
        super(loginId, displayName);
    }

    public void change(String displayName, boolean active) {
        rename(displayName);
        setActive(active);
    }
}
