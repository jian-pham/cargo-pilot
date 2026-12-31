package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

/** What a company lets a group of its people do. */
@Entity
@Table(schema = "platform")
public class Role extends BaseEntity {
    /** The code of the role that manages the company itself. Every company has it. */
    public static final String ADMINISTRATOR = "ADMIN";

    @Column(updatable = false)
    private String code;

    private String name;

    /** Has every control, and nobody changes it. Only a migration makes one. */
    @Column(updatable = false)
    private boolean system;

    /** Codes of controls. Empty for a role of the system, which needs no list. */
    @ElementCollection
    @CollectionTable(schema = "platform", name = "role_permission",
            joinColumns = @JoinColumn(name = "role_code", referencedColumnName = "code"))
    @Column(name = "permission")
    private Set<String> permissions = new HashSet<>();

    protected Role() {}

    public Role(String code, String name) {
        this.code = code;
        this.name = name;
    }

    public void rename(String name) {
        this.name = name;
    }

    /** Changes the set in place, so that the history sees what was taken away and what was added. */
    public void allowOnly(Collection<String> permissions) {
        this.permissions.retainAll(permissions);
        this.permissions.addAll(permissions);
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public boolean isSystem() {
        return system;
    }

    public Set<String> getPermissions() {
        return permissions;
    }
}
