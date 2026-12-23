package dev.cargopilot.platform.entity;

import dev.cargopilot.common.signin.Account;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A user of a company. */
@Entity
@Table(schema = "platform")
public class AppUser extends Account {
    private String email;
    private String roleCode;
    private String officeCode;

    protected AppUser() {}

    /** Without a password: a link lets the user choose one. */
    public AppUser(String loginId, String displayName, String email, String roleCode, String officeCode) {
        super(loginId, displayName);
        this.email = email;
        this.roleCode = roleCode;
        this.officeCode = officeCode;
    }

    public String getEmail() {
        return email;
    }

    public String getRoleCode() {
        return roleCode;
    }

    @Override
    public String getOfficeCode() {
        return officeCode;
    }
}
