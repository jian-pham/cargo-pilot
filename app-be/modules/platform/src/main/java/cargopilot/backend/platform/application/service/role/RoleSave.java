package cargopilot.backend.platform.application.service.role;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.ProgramButton;
import cargopilot.backend.platform.application.dto.role.NewRole;
import cargopilot.backend.platform.application.port.in.RightsService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.application.port.out.RoleStore;
import cargopilot.backend.platform.domain.error.PlatformError;
import cargopilot.backend.platform.domain.model.Role;
import java.util.HashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Made for one call, because it asks what the caller may give away. */
class RoleSave implements SaveSteps<NewRole, RoleSave.Change, Role> {
    /** The name and the rights are changed by calls of their own. What is null stays. */
    record Change(String name, Set<String> controls) {}

    private final RoleStore roles;
    private final AppUserStore users;
    private final RightsService rights;
    private final PackageCheck packages;
    private final Map<String, MenuControl> controls;
    private final RequestContext caller;

    /** @param controls every one that there is, by its code */
    RoleSave(RoleStore roles, AppUserStore users, RightsService rights, PackageCheck packages, Map<String, MenuControl> controls, RequestContext caller) {
        this.roles = roles;
        this.users = users;
        this.rights = rights;
        this.packages = packages;
        this.controls = controls;
        this.caller = caller;
    }

    @Override
    public String name() {
        return "role";
    }

    @Override
    public RoleStore repository() {
        return roles;
    }

    /** One of the system is refused before anything else about it. */
    @Override
    public Role find(long id) {
        var role = SaveSteps.super.find(id);
        if (role.isSystem()) {
            throw Problem.of(PlatformError.ROLE_IS_SYSTEM, role.getCode() + " belongs to the system");
        }
        return role;
    }

    @Override
    public Role create(NewRole body) {
        var role = new Role(body.code(), TextCleaner.clean(body.name()));
        give(role, body.controls());
        return role;
    }

    @Override
    public void change(Role role, Change body) {
        if (body.name() != null) {
            role.rename(TextCleaner.clean(body.name()));
        }
        if (body.controls() != null) {
            give(role, body.controls());
        }
    }

    /** A user who gets the role in the meantime makes the database refuse it. */
    @Override
    public void checkDelete(Saving<Role> saving) {
        var role = saving.record();
        if (users.existsByRolesId(role.getId())) {
            throw Problem.of(PlatformError.ROLE_IN_USE, "users have the role " + role.getCode());
        }
    }

    /**
     * Leaves the role with these controls, and with those it has outside the package. A code of a button that was removed goes. The rights
     * are asked here and not in the check: whoever changes a role of their own would have the new rights by then.
     */
    private void give(Role role, Set<String> codes) {
        if (!controls.keySet().containsAll(codes)) {
            throw Problem.field("controls", FieldError.INVALID);
        }
        var wanted = new HashSet<>(codes);
        codes.stream().map(ProgramButton::openingOf).filter(controls::containsKey).forEach(wanted::add);
        var added = new HashSet<>(wanted);
        added.removeAll(role.getPermissions());
        added.stream().map(code -> controls.get(code).programCode()).filter(Objects::nonNull).forEach(program -> packages.requireShown(caller.tenant(), program));
        rights.requireOwn(caller.loginId(), added);
        role.getPermissions().stream().filter(code -> controls.containsKey(code) && !isInPackage(packages, caller, controls.get(code))).forEach(wanted::add);
        role.allowOnly(wanted);
    }

    static boolean isInPackage(PackageCheck packages, RequestContext caller, MenuControl control) {
        return control.programCode() == null || packages.shows(caller.tenant(), control.programCode());
    }
}
