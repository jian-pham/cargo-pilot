package dev.cargopilot.platform.application.service.menu;

import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.NeededPrograms;
import dev.cargopilot.platform.api.ProductMenuService;
import dev.cargopilot.platform.api.ProgramButton;
import dev.cargopilot.platform.application.port.out.MenuAreaStore;
import dev.cargopilot.platform.application.port.out.MenuGroupStore;
import dev.cargopilot.platform.application.port.out.ProgramControlStore;
import dev.cargopilot.platform.application.port.out.ProgramStore;
import dev.cargopilot.platform.domain.model.MenuEntry;
import dev.cargopilot.platform.domain.model.MenuGroup;
import dev.cargopilot.platform.domain.model.Program;
import java.util.ArrayList;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ProductMenuServiceImpl implements ProductMenuService {
    private final MenuAreaStore areas;
    private final MenuGroupStore groups;
    private final ProgramStore programs;
    private final ProgramControlStore controls;

    ProductMenuServiceImpl(MenuAreaStore areas, MenuGroupStore groups, ProgramStore programs, ProgramControlStore controls) {
        this.areas = areas;
        this.groups = groups;
        this.programs = programs;
        this.controls = controls;
    }

    @Override
    public Product read() {
        var menu = new ArrayList<MenuNode>();
        areas.findAll().forEach(area -> menu.add(node(MenuKind.AREA, area, area.getCode(), null, false)));
        // The areas and then the groups are in the session by now, so nothing here asks the database again.
        groups.findAll().forEach(group -> menu.add(node(MenuKind.GROUP, group, codeOf(group), group.getMenuArea().getCode(), false)));
        var all = programs.findAll();
        // Out of the menu until the standard shows it, built or not. Without the needed ones nobody could.
        all.forEach(program -> menu.add(node(MenuKind.PROGRAM, program, program.getCode(), codeOf(program.getMenuGroup()), !NeededPrograms.contains(program.getCode()))));
        return new Product(menu, all.stream().filter(Program::isBuilt).map(Program::getCode).collect(Collectors.toUnmodifiableSet()),
                controls.findAll().stream().filter(control -> control.getProgramCode() != null)
                        .map(control -> new ProgramButton(control.getProgramCode(), control.getCode())).collect(Collectors.toUnmodifiableSet()));
    }

    private static MenuNode node(MenuKind kind, MenuEntry entry, String code, String parent, boolean hidden) {
        return new MenuNode(kind, code, parent, entry.getName(), entry.getNames(), null, entry.getSortOrder(), hidden);
    }

    /** The code of a group alone is unique in its area only. */
    private static String codeOf(MenuGroup group) {
        return group.getMenuArea().getCode() + "_" + group.getCode();
    }
}
