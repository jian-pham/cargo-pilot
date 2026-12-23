package dev.cargopilot.platform.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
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
