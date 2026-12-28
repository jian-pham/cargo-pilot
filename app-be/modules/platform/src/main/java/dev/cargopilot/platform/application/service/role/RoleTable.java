package dev.cargopilot.platform.application.service.role;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.application.dto.role.RoleControlResponse;
import dev.cargopilot.platform.application.dto.role.RoleControlsResponse;
import dev.cargopilot.platform.application.mapper.RoleMapper;
import dev.cargopilot.platform.application.service.menu.CompanyMenu;
import dev.cargopilot.platform.domain.model.Role;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** The table of screens and controls of one role, in the order of the menu. */
@Component
class RoleTable {
    /** No program has this code. For controls without a screen, which come last. */
    private static final String NO_PROGRAM = "";

    private final Controls controls;
    private final CompanyMenu menu;
    private final PackageCheck packages;
    private final RoleMapper mapper;

    RoleTable(Controls controls, CompanyMenu menu, PackageCheck packages, RoleMapper mapper) {
        this.controls = controls;
        this.menu = menu;
        this.packages = packages;
        this.mapper = mapper;
    }

    RoleControlsResponse of(Role role, RequestContext caller) {
        var ofProgram = controls.all().stream().filter(control -> RoleSave.isInPackage(packages, caller, control))
                .collect(Collectors.groupingBy(control -> Objects.requireNonNullElse(control.programCode(), NO_PROGRAM)));
        var rows = new ArrayList<RoleControlResponse>();
        menu.now().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM)
                .forEach(program -> rows.addAll(rows(program, ofProgram.getOrDefault(program.code(), List.of()), role, caller)));
        rows.addAll(rows(null, ofProgram.getOrDefault(NO_PROGRAM, List.of()), role, caller));
        return new RoleControlsResponse(mapper.toResponse(role), rows);
    }

    private List<RoleControlResponse> rows(MenuNode program, List<MenuControl> some, Role role, RequestContext caller) {
        return some.stream().map(control -> mapper.toResponse(control, program, role.isSystem() || role.getPermissions().contains(control.code()), caller.locale())).toList();
    }
}
