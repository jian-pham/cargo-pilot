package cargopilot.backend.platform.application.service.role;

import cargopilot.backend.common.security.port.PermissionLookup.Right;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.ScreenButton;
import cargopilot.backend.platform.api.ScreenButtons;
import cargopilot.backend.platform.api.StandardMenu;
import cargopilot.backend.platform.application.port.out.ProgramControlStore;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Everything that can be allowed in the current company: what the product has, from its database, and what was added, from memory. */
@Component
public class Controls {
    private final ProgramControlStore product;
    private final StandardMenu standard;

    Controls(ProgramControlStore product, StandardMenu standard) {
        this.product = product;
        this.standard = standard;
    }

    /** In the order in which each program shows them. */
    List<MenuControl> all() {
        var all = new ArrayList<MenuControl>();
        product.findAllByOrderBySortOrderAscIdAsc().forEach(control -> all.add(new MenuControl(control.getProgramCode(), control.getCode(), control.getName(), control.getNames())));
        all.addAll(ofAddedPrograms());
        return ScreenButtons.controls(all, standard.buttons());
    }

    /** Without those that no screen has. */
    public Map<String, List<MenuControl>> byProgram() {
        return all().stream().filter(control -> Objects.nonNull(control.programCode())).collect(Collectors.groupingBy(MenuControl::programCode));
    }

    /** Those that this database does not know. Costs no query. */
    List<MenuControl> added() {
        return ScreenButtons.controls(ofAddedPrograms(), standard.buttons().stream().filter(button -> !button.ofPage()).toList());
    }

    private List<MenuControl> ofAddedPrograms() {
        return standard.added().stream().map(AddedProgram::controls).flatMap(List::stream).toList();
    }

    /** Those that are taken off for everybody. */
    Set<String> takenOff() {
        return standard.buttons().stream().filter(button -> !button.values().shown()).map(ScreenButton::code).collect(Collectors.toSet());
    }

    /** What the functions of these buttons need besides. */
    List<Right> following(Collection<String> held) {
        return standard.buttons().stream().filter(button -> held.contains(button.code()))
                .flatMap(button -> button.rights().stream().map(right -> new Right(right, button.program()))).toList();
    }
}
