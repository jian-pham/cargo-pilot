package dev.cargopilot.platform.service.impl;

import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.StandardMenu;
import dev.cargopilot.platform.repository.ProgramControlRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Everything that can be allowed in the current company: what the product has, from its database, and what was added, from memory. */
@Component
class Controls {
    private final ProgramControlRepository product;
    private final StandardMenu standard;

    Controls(ProgramControlRepository product, StandardMenu standard) {
        this.product = product;
        this.standard = standard;
    }

    /** In the order in which each program shows them. */
    List<MenuControl> all() {
        var all = new ArrayList<MenuControl>();
        product.findAllByOrderBySortOrderAscIdAsc().forEach(control -> all.add(new MenuControl(control.getProgramCode(), control.getCode(), control.getName(), control.getNames())));
        all.addAll(added());
        return all;
    }

    /** Without those that no screen has. */
    Map<String, List<MenuControl>> byProgram() {
        return all().stream().filter(control -> Objects.nonNull(control.programCode())).collect(Collectors.groupingBy(MenuControl::programCode));
    }

    /** Costs no query. */
    List<MenuControl> added() {
        return standard.added().stream().map(AddedProgram::controls).flatMap(List::stream).toList();
    }
}
