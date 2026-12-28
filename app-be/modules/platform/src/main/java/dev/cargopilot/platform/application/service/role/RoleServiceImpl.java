package dev.cargopilot.platform.application.service.role;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.application.dto.role.NewRole;
import dev.cargopilot.platform.application.dto.role.RoleChange;
import dev.cargopilot.platform.application.dto.role.RoleControlResponse;
import dev.cargopilot.platform.application.dto.role.RoleControlsChange;
import dev.cargopilot.platform.application.dto.role.RoleControlsResponse;
import dev.cargopilot.platform.application.dto.role.RoleResponse;
import dev.cargopilot.platform.application.mapper.RoleMapper;
import dev.cargopilot.platform.application.port.in.RightsService;
import dev.cargopilot.platform.application.port.in.RoleService;
import dev.cargopilot.platform.application.port.out.AppUserStore;
import dev.cargopilot.platform.application.port.out.RoleStore;
import dev.cargopilot.platform.application.service.menu.CompanyMenu;
import dev.cargopilot.platform.domain.error.PlatformError;
import dev.cargopilot.platform.domain.model.Role;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class RoleServiceImpl implements RoleService {
    private static final Sort BY_CODE = Sort.by("code");
    /** No program has this code. For controls without a screen, which come last. */
    private static final String NO_PROGRAM = "";

    private final RoleStore roles;
    private final AppUserStore users;
    private final Controls controls;
    private final CompanyMenu menu;
    private final RightsService rights;
    private final PackageCheck packages;
    private final RoleMapper mapper;
    private final CompanySettings settings;
    private final Saves saves;

    RoleServiceImpl(RoleStore roles, AppUserStore users, Controls controls, CompanyMenu menu, RightsService rights,
            PackageCheck packages, RoleMapper mapper, CompanySettings settings, Saves saves) {
        this.roles = roles;
        this.users = users;
        this.controls = controls;
        this.menu = menu;
        this.rights = rights;
        this.packages = packages;
        this.mapper = mapper;
        this.settings = settings;
        this.saves = saves;
    }

    @Override
    public PageResult<RoleResponse> list(PageQuery asked) {
        var query = asked.orSize(() -> settings.pageSize("ADM_ORG_ROL"));
        return PageResult.of(query, roles.search(query.like(), query.toPageable(BY_CODE)), mapper::toResponse);
    }

    @Override
    @Transactional
    public RoleControlsResponse create(NewRole body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        return answer(saves.create(steps(caller), body), caller);
    }

    @Override
    @Transactional
    public RoleResponse rename(long id, RoleChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        return mapper.toResponse(saves.change(steps(caller), id, body.version(), new RoleSave.Change(body.name(), null)));
    }

    @Override
    @Transactional
    public void delete(long id, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var role = steps(caller).find(id);
        if (users.existsByRolesId(id)) {
            throw Problem.of(PlatformError.ROLE_IN_USE, "users have the role " + role.getCode());
        }
        // A user who got the role in the meantime refuses it at the end of this call.
        roles.delete(role);
    }

    @Override
    public RoleControlsResponse controls(long id, RequestContext caller) {
        return answer(existing(id), caller);
    }

    @Override
    @Transactional
    public RoleControlsResponse changeControls(long id, RoleControlsChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        return answer(saves.change(steps(caller), id, body.version(), new RoleSave.Change(null, body.controls())), caller);
    }

    private RoleSave steps(RequestContext caller) {
        return new RoleSave(roles, rights, packages, controls.all().stream().collect(Collectors.toMap(MenuControl::code, Function.identity())), caller);
    }

    private RoleControlsResponse answer(Role role, RequestContext caller) {
        var ofProgram = controls.all().stream().filter(control -> RoleSave.isInPackage(packages, caller, control))
                .collect(Collectors.groupingBy(control -> Objects.requireNonNullElse(control.programCode(), NO_PROGRAM)));
        var answer = new ArrayList<RoleControlResponse>();
        menu.now().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM)
                .forEach(program -> add(answer, program, ofProgram.getOrDefault(program.code(), List.of()), role, caller));
        add(answer, null, ofProgram.getOrDefault(NO_PROGRAM, List.of()), role, caller);
        return new RoleControlsResponse(mapper.toResponse(role), answer);
    }

    private void add(List<RoleControlResponse> answer, MenuNode program, List<MenuControl> some, Role role, RequestContext caller) {
        some.forEach(control -> answer.add(mapper.toResponse(control, program,
                role.isSystem() || role.getPermissions().contains(control.code()), caller.locale())));
    }

    private Role existing(long id) {
        return roles.findById(id).orElseThrow(() -> Problem.notFound("role", id));
    }
}
