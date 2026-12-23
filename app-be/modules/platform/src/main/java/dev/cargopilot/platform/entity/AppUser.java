package dev.cargopilot.platform.entity;

import dev.cargopilot.common.paging.PageLimits;
import dev.cargopilot.common.signin.Account;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;
import org.hibernate.annotations.BatchSize;

/** A user of a company. */
@Entity
@Table(schema = "platform")
public class AppUser extends Account {
    private String email;

    private String officeCode;

    // One query for the roles of a whole page of users.
    @BatchSize(size = PageLimits.MAX_SIZE)
    @ManyToMany
    @JoinTable(schema = "platform", name = "user_role", joinColumns = @JoinColumn(name = "user_id"), inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    protected AppUser() {}

    /** Without a password: a link lets the user choose one. */
    public AppUser(String loginId, String displayName, String email, String officeCode, Collection<Role> roles) {
        super(loginId, displayName);
        this.email = email;
        this.officeCode = officeCode;
        this.roles.addAll(roles);
    }

    public String getEmail() {
        return email;
    }

    @Override
    public String getOfficeCode() {
        return officeCode;
    }

    public Set<Role> getRoles() {
        return Set.copyOf(roles);
    }

    public boolean isAdministrator() {
        return getRoles().stream().anyMatch(role -> role.getCode().equals(Role.ADMINISTRATOR));
    }
}
