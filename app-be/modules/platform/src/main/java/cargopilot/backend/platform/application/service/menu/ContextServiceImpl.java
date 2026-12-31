package cargopilot.backend.platform.application.service.menu;

import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.ButtonValues;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.api.ScreenButton;
import cargopilot.backend.platform.api.StandardMenu;
import cargopilot.backend.platform.application.dto.menu.ContextResponse;
import cargopilot.backend.platform.application.dto.menu.ProgramResponse;
import cargopilot.backend.platform.application.mapper.ContextMapper;
import cargopilot.backend.platform.application.port.in.ContextService;
import cargopilot.backend.platform.application.port.in.OwnSettingService;
import cargopilot.backend.platform.application.port.in.RightsService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.application.port.out.OfficeStore;
import cargopilot.backend.platform.application.port.out.ProgramStore;
import cargopilot.backend.platform.application.service.role.Controls;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ContextServiceImpl implements ContextService {
    private final ProgramStore programs;
    private final Controls controls;
    private final StandardMenu standard;
    private final OfficeStore offices;
    private final AppUserStore users;
    private final TenantRegistry tenants;
    private final CompanyMenu menu;
    private final PackageCheck packages;
    private final RightsService rights;
    private final OwnSettingService settings;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramStore programs, Controls controls, StandardMenu standard, OfficeStore offices, AppUserStore users,
            TenantRegistry tenants, CompanyMenu menu, PackageCheck packages, RightsService rights, OwnSettingService settings, ContextMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.standard = standard;
        this.offices = offices;
        this.users = users;
        this.tenants = tenants;
        this.menu = menu;
        this.packages = packages;
        this.rights = rights;
        this.settings = settings;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        boolean administers = users.existsByLoginIdAndActiveTrueAndRolesSystemTrue(caller.loginId());
        var codes = programsOf(caller, administers);
        // Not caller.permissions(): a right that only follows from a button does not show another button that needs it.
        var held = rights.held(caller.loginId());
        return mapper.toResponse(caller, tenants.nameOf(caller.tenant()), office, screens(codes, held, caller.locale()), settings.of(caller.loginId()));
    }

    /** The codes of the programs that the caller can open. */
    private Set<String> programsOf(RequestContext caller, boolean administers) {
        var added = standard.added().stream().collect(Collectors.toMap(AddedProgram::code, Function.identity()));
        var codes = new HashSet<String>();
        // An added program can have a code that the product keeps for a screen that is not built. It is then the added one that counts.
        programs.findMenu(caller.permissions(), administers).stream().filter(program -> !added.containsKey(program.getCode()))
                // Its permission can be on the button of another program, so having that is not enough.
                .filter(program -> !program.isBuilt() || packages.shows(caller.tenant(), program.getCode()))
                .forEach(program -> codes.add(program.getCode()));
        added.values().stream().filter(program -> administers || program.controls().stream().map(MenuControl::code).anyMatch(caller.permissions()::contains))
                .filter(program -> packages.shows(caller.tenant(), program.code())).forEach(program -> codes.add(program.code()));
        return codes;
    }

    private List<ProgramResponse> screens(Set<String> codes, Set<String> held, Locale locale) {
        var buttons = buttonsOf(codes, held);
        var urls = standard.urls();
        var allowed = controls.byProgram();
        var tree = menu.now();
        return tree.inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && codes.contains(node.code())).map(node -> {
            var group = tree.parent(node);
            return mapper.toResponse(node, urls.get(node.code()), mapper.toArea(tree.parent(group), locale), mapper.toGroup(group, locale),
                    allowed.getOrDefault(node.code(), List.of()).stream().filter(control -> held.contains(control.code())).toList(),
                    buttons.getOrDefault(node.code(), List.of()), tree.isOutOfSight(node), locale);
        }).toList();
    }

    /** By the code of the program. One that opens a program which the user does not have is left out. */
    private Map<String, List<ScreenButton>> buttonsOf(Set<String> codes, Set<String> held) {
        return standard.buttons().stream().filter(button -> !button.missing() && held.contains(button.code()))
                .filter(button -> !ButtonValues.OPEN_PROGRAM.equals(button.values().function()) || codes.contains(button.values().target()))
                .collect(Collectors.groupingBy(ScreenButton::program));
    }
}
