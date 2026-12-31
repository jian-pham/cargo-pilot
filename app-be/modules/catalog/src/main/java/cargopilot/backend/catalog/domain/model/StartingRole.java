package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

/** What a role may do in a company that is new. Later the role belongs to the company. ADMIN is not here: it always has everything. */
@Entity
@Table(schema = "catalog")
public class StartingRole extends BaseEntity {
    private String code;
    private String name;

    @ElementCollection
    @CollectionTable(schema = "catalog", name = "starting_role_control", joinColumns = @JoinColumn(name = "role_code", referencedColumnName = "code"))
    private Set<StartingControl> controls = new HashSet<>();

    protected StartingRole() {}

    public void allowOnly(Collection<StartingControl> wanted) {
        controls.retainAll(wanted);
        controls.addAll(wanted);
    }

    /** Buttons that do not exist any more. */
    public void takeAway(String program, Collection<String> codes) {
        controls.removeIf(control -> control.programCode().equals(program) && codes.contains(control.controlCode()));
    }

    /** When the code of a program changed. */
    public void renameProgram(String from, String to) {
        var had = controls.stream().filter(control -> control.programCode().equals(from)).toList();
        had.forEach(controls::remove);
        had.forEach(control -> controls.add(new StartingControl(to, control.controlCode())));
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    /** The codes of the buttons. */
    public Set<String> getControlCodes() {
        return controls.stream().map(StartingControl::controlCode).collect(Collectors.toUnmodifiableSet());
    }
}
