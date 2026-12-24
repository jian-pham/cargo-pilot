package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.ProgramButton;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.dto.NewRole;
import dev.cargopilot.platform.dto.RoleChange;
import dev.cargopilot.platform.dto.RoleControlResponse;
import dev.cargopilot.platform.dto.RoleControlsChange;
import dev.cargopilot.platform.dto.RoleControlsResponse;
import dev.cargopilot.platform.dto.RoleResponse;
import dev.cargopilot.platform.entity.ProgramControl;
import dev.cargopilot.platform.entity.Role;
import dev.cargopilot.platform.mapper.RoleMapper;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.ProgramControlRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import dev.cargopilot.platform.service.RightsService;
import dev.cargopilot.platform.service.RoleService;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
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

    private final RoleRepository roles;
    private final AppUserRepository users;
    private final ProgramControlRepository controls;
    private final CompanyMenu menu;
    private final RightsService rights;
    private final PackageCheck packages;
    private final RoleMapper mapper;
    private final CompanySettings settings;

    RoleServiceImpl(RoleRepository roles, AppUserRepository users, ProgramControlRepository controls, CompanyMenu menu, RightsService rights,
            PackageCheck packages, RoleMapper mapper, CompanySettings settings) {
        this.roles = roles;
        this.users = users;
        this.controls = controls;
        this.menu = menu;
        this.rights = rights;
        this.packages = packages;
        this.mapper = mapper;
        this.settings = settings;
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
        var role = new Role(body.code(), TextCleaner.clean(body.name()));
        give(role, body.controls(), caller);
        return answer(roles.saveAndFlush(role), caller);
    }

    @Override
    @Transactional
    public RoleResponse rename(long id, RoleChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var role = changeable(id);
        Problem.checkVersion(body.version(), role.getVersion());
        role.rename(TextCleaner.clean(body.name()));
        return mapper.toResponse(roles.saveAndFlush(role));
    }

    @Override
    @Transactional
    public void delete(long id, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var role = changeable(id);
        if (users.existsByRolesId(id)) {
            throw Problem.of(PlatformError.ROLE_IN_USE, "users have the role " + role.getCode());
        }
        roles.delete(role);
        // Here, so that a user who got the role in the meantime refuses this call and not a later step.
        roles.flush();
    }

    @Override
    public RoleControlsResponse controls(long id, RequestContext caller) {
        return answer(existing(id), caller);
    }

    @Override
    @Transactional
    public RoleControlsResponse changeControls(long id, RoleControlsChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var role = changeable(id);
        Problem.checkVersion(body.version(), role.getVersion());
        give(role, body.controls(), caller);
        return answer(roles.saveAndFlush(role), caller);
    }

    /** Leaves the role with these controls, and with those it has outside the package. */
    private void give(Role role, Set<String> codes, RequestContext caller) {
        var all = controls.findAll().stream().collect(Collectors.toMap(ProgramControl::getCode, Function.identity()));
        if (!all.keySet().containsAll(codes)) {
            throw Problem.field("controls", FieldError.INVALID);
        }
        var wanted = new HashSet<>(codes);
        codes.stream().map(ProgramButton::openingOf).filter(all::containsKey).forEach(wanted::add);
        var added = new HashSet<>(wanted);
        added.removeAll(role.getPermissions());
        added.stream().map(code -> all.get(code).getProgramCode()).filter(Objects::nonNull).forEach(program -> packages.requireShown(caller.tenant(), program));
        rights.requireOwn(caller.loginId(), added);
        role.getPermissions().stream().filter(code -> !isInPackage(all.get(code), caller)).forEach(wanted::add);
        role.allowOnly(wanted);
    }

    private boolean isInPackage(ProgramControl control, RequestContext caller) {
        return control.getProgramCode() == null || packages.shows(caller.tenant(), control.getProgramCode());
    }

    private RoleControlsResponse answer(Role role, RequestContext caller) {
        var ofProgram = controls.findAllByOrderBySortOrderAscIdAsc().stream().filter(control -> isInPackage(control, caller))
                .collect(Collectors.groupingBy(control -> Objects.requireNonNullElse(control.getProgramCode(), NO_PROGRAM)));
        var answer = new ArrayList<RoleControlResponse>();
        menu.now().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM)
                .forEach(program -> add(answer, program, ofProgram.getOrDefault(program.code(), List.of()), role, caller));
        add(answer, null, ofProgram.getOrDefault(NO_PROGRAM, List.of()), role, caller);
        return new RoleControlsResponse(mapper.toResponse(role), answer);
    }

    private void add(List<RoleControlResponse> answer, MenuNode program, List<ProgramControl> some, Role role, RequestContext caller) {
        some.forEach(control -> answer.add(mapper.toResponse(control, program,
                role.isSystem() || role.getPermissions().contains(control.getCode()), caller.locale())));
    }

    private Role changeable(long id) {
        var role = existing(id);
        if (role.isSystem()) {
            throw Problem.of(PlatformError.ROLE_IS_SYSTEM, role.getCode() + " belongs to the system");
        }
        return role;
    }

    private Role existing(long id) {
        return roles.findById(id).orElseThrow(() -> Problem.notFound("role", id));
    }
}
