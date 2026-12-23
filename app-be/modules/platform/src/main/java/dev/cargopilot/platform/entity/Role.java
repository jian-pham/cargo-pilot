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

/** Others refer to a role by its code, not by its id. */
@Entity
@Table(schema = "platform")
public class Role extends BaseEntity {
    /** The code of the role that manages the company itself. Every company has it. */
    public static final String ADMINISTRATOR = "ADMIN";

    private String code;
    private String name;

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

    public Set<String> getPermissions() {
        return permissions;
    }
}
