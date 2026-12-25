package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.StandardMenu;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.service.ContextService;
import dev.cargopilot.platform.service.OwnSettingService;
import java.util.HashMap;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ContextServiceImpl implements ContextService {
    private final ProgramRepository programs;
    private final Controls controls;
    private final StandardMenu standard;
    private final OfficeRepository offices;
    private final AppUserRepository users;
    private final TenantRegistry tenants;
    private final CompanyMenu menu;
    private final PackageCheck packages;
    private final OwnSettingService settings;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramRepository programs, Controls controls, StandardMenu standard, OfficeRepository offices, AppUserRepository users,
            TenantRegistry tenants, CompanyMenu menu, PackageCheck packages, OwnSettingService settings, ContextMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.standard = standard;
        this.offices = offices;
        this.users = users;
        this.tenants = tenants;
        this.menu = menu;
        this.packages = packages;
        this.settings = settings;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        boolean administers = users.existsByLoginIdAndActiveTrueAndRolesSystemTrue(caller.loginId());
        var added = standard.added().stream().collect(Collectors.toMap(AddedProgram::code, Function.identity()));
        // An added program can have a code that the product keeps for a screen that is not built. It is then the added one that counts.
        var paths = new HashMap<String, String>();
        programs.findMenu(caller.permissions(), administers).stream().filter(program -> !added.containsKey(program.getCode()))
                // Its permission can be on the button of another program, so having that is not enough.
                .filter(program -> !program.isBuilt() || packages.shows(caller.tenant(), program.getCode()))
                .forEach(program -> paths.put(program.getCode(), program.getPath()));
        added.values().stream().filter(program -> administers || program.controls().stream().map(MenuControl::code).anyMatch(caller.permissions()::contains))
                .filter(program -> packages.shows(caller.tenant(), program.code())).forEach(program -> paths.put(program.code(), null));
        var allowed = controls.byProgram();
        var tree = menu.now();
        var screens = tree.inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && paths.containsKey(node.code())).map(node -> {
            var group = tree.parent(node);
            return mapper.toResponse(node, paths.get(node.code()), mapper.toArea(tree.parent(group), caller.locale()), mapper.toGroup(group, caller.locale()),
                    allowed.getOrDefault(node.code(), List.of()).stream().filter(control -> caller.permissions().contains(control.code())).toList(), tree.isOutOfSight(node), caller.locale());
        }).toList();
        return mapper.toResponse(caller, tenants.nameOf(caller.tenant()), office, screens, settings.of(caller.loginId()));
    }
}
