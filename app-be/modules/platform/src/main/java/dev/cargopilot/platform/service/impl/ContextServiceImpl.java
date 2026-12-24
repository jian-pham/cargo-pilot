package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.entity.Program;
import dev.cargopilot.platform.entity.ProgramControl;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.ProgramControlRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.service.ContextService;
import dev.cargopilot.platform.service.ShortcutService;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ContextServiceImpl implements ContextService {
    private final ProgramRepository programs;
    private final ProgramControlRepository controls;
    private final OfficeRepository offices;
    private final AppUserRepository users;
    private final TenantRegistry tenants;
    private final CompanyMenu menu;
    private final PackageCheck packages;
    private final ShortcutService shortcuts;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramRepository programs, ProgramControlRepository controls, OfficeRepository offices, AppUserRepository users, TenantRegistry tenants,
            CompanyMenu menu, PackageCheck packages, ShortcutService shortcuts, ContextMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.offices = offices;
        this.users = users;
        this.tenants = tenants;
        this.menu = menu;
        this.packages = packages;
        this.shortcuts = shortcuts;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        var open = programs.findMenu(caller.permissions(), users.existsByLoginIdAndActiveTrueAndRolesSystemTrue(caller.loginId())).stream()
                // Its permission can be on the button of another program, so having that is not enough.
                .filter(program -> !program.isBuilt() || packages.shows(caller.tenant(), program.getCode()))
                .collect(Collectors.toMap(Program::getCode, Function.identity()));
        var allowed = controls.findByCodeInOrderBySortOrderAscIdAsc(caller.permissions()).stream().filter(control -> control.getProgramCode() != null)
                .collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var tree = menu.now();
        var screens = tree.inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && open.containsKey(node.code())).map(node -> {
            var group = tree.parent(node);
            return mapper.toResponse(node, open.get(node.code()).getPath(), mapper.toArea(tree.parent(group), caller.locale()), mapper.toGroup(group, caller.locale()),
                    allowed.getOrDefault(node.code(), List.of()), tree.isOutOfSight(node), caller.locale());
        }).toList();
        return mapper.toResponse(caller, tenants.nameOf(caller.tenant()), office, screens, shortcuts.of(caller.loginId()));
    }
}
