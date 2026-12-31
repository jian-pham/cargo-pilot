package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.paging.PageLimits;
import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;
import org.hibernate.annotations.BatchSize;

/** A named list of programs and limits. Not called Package: every Java class sees java.lang.Package. */
@Entity
@Table(schema = "catalog", name = "package")
public class SubscriptionPackage extends BaseEntity {
    private String code;
    private String name;
    private int maxUsers;

    // One query for the programs of a whole page of packages.
    @BatchSize(size = PageLimits.MAX_SIZE)
    @ManyToMany
    @JoinTable(schema = "catalog", name = "package_program",
            joinColumns = @JoinColumn(name = "package_id"), inverseJoinColumns = @JoinColumn(name = "program_id"))
    private Set<Program> programs = new HashSet<>();

    protected SubscriptionPackage() {}

    public SubscriptionPackage(String code, String name, int maxUsers, Collection<Program> programs) {
        this.code = code;
        change(name, maxUsers, programs);
    }

    public final void change(String name, int maxUsers, Collection<Program> programs) {
        this.name = name;
        this.maxUsers = maxUsers;
        this.programs.retainAll(programs);
        this.programs.addAll(programs);
    }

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
