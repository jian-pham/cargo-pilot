package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.HashSet;
import java.util.Set;

/** A named list of programs and limits. Not called Package: every Java class sees java.lang.Package. */
@Entity
@Table(schema = "catalog", name = "package")
public class SubscriptionPackage extends BaseEntity {
    private String code;
    private String name;
    private int maxUsers;

    @ManyToMany
    @JoinTable(schema = "catalog", name = "package_program",
            joinColumns = @JoinColumn(name = "package_id"), inverseJoinColumns = @JoinColumn(name = "program_id"))
    private Set<Program> programs = new HashSet<>();

    protected SubscriptionPackage() {}

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public int getMaxUsers() {
        return maxUsers;
    }

    public Set<Program> getPrograms() {
        return Set.copyOf(programs);
    }
}
