package dev.cargopilot.platform.entity;

import dev.cargopilot.common.signin.Account;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A user of a company. */
@Entity
@Table(schema = "platform")
public class AppUser extends Account {
    private String roleCode;
    private String officeCode;

    public String getRoleCode() {
        return roleCode;
    }

    public String getOfficeCode() {
        return officeCode;
    }
}
