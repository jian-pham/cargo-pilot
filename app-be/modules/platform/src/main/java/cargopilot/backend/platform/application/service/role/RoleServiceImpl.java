package cargopilot.backend.platform.application.service.role;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.Saves;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.application.dto.role.NewRole;
import cargopilot.backend.platform.application.dto.role.RoleChange;
import cargopilot.backend.platform.application.dto.role.RoleControlsChange;
import cargopilot.backend.platform.application.dto.role.RoleControlsResponse;
import cargopilot.backend.platform.application.dto.role.RoleResponse;
import cargopilot.backend.platform.application.mapper.RoleMapper;
import cargopilot.backend.platform.application.port.in.RightsService;
import cargopilot.backend.platform.application.port.in.RoleService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.application.port.out.RoleStore;
import cargopilot.backend.platform.domain.error.PlatformError;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class RoleServiceImpl implements RoleService {
    private static final Sort BY_CODE = Sort.by("code");

    private final RoleStore roles;
    private final AppUserStore users;
    private final Controls controls;
    private final RoleTable table;
    private final RightsService rights;
    private final PackageCheck packages;
    private final RoleMapper mapper;
    private final CompanySettings settings;
    private final Saves saves;

    RoleServiceImpl(RoleStore roles, AppUserStore users, Controls controls, RoleTable table, RightsService rights,
            PackageCheck packages, RoleMapper mapper, CompanySettings settings, Saves saves) {
        this.roles = roles;
        this.users = users;
        this.controls = controls;
        this.table = table;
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
        return table.of(saves.create(steps(caller), body), caller);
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
        return table.of(roles.findById(id).orElseThrow(() -> Problem.notFound("role", id)), caller);
    }

    @Override
    @Transactional
    public RoleControlsResponse changeControls(long id, RoleControlsChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        return table.of(saves.change(steps(caller), id, body.version(), new RoleSave.Change(null, body.controls())), caller);
    }

    private RoleSave steps(RequestContext caller) {
        return new RoleSave(roles, rights, packages, controls.all().stream().collect(Collectors.toMap(MenuControl::code, Function.identity())), caller);
    }
}
