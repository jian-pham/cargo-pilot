package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.entity.Role;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.service.RightsService;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Without a transaction of its own: the lookup is one statement on every request, and beginning and ending one would be two more. */
@Service
class RightsServiceImpl implements RightsService {
    private final AppUserRepository users;
    private final Controls controls;

    RightsServiceImpl(AppUserRepository users, Controls controls) {
        this.users = users;
        this.controls = controls;
    }

    @Override
    public Optional<SignedInUser> find(String loginId) {
        var rows = users.findRights(loginId);
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        var rights = rows.stream().filter(row -> row.permission() != null).map(row -> new Right(row.permission(), row.program())).collect(Collectors.toCollection(ArrayList::new));
        rights.addAll(added(loginId));
        return Optional.of(new SignedInUser(rows.getFirst().office(), rows.getFirst().zone(), rights));
    }

    /** Two queries more, and only while there are such rights. */
    private List<Right> added(String loginId) {
        var added = controls.added();
        if (added.isEmpty()) {
            return List.of();
        }
        var held = users.existsByLoginIdAndActiveTrueAndRolesSystemTrue(loginId) ? null : users.findHeld(loginId, added.stream().map(MenuControl::code).toList());
        return added.stream().filter(control -> held == null || held.contains(control.code())).map(control -> new Right(control.code(), control.programCode())).toList();
    }

    @Override
    public void requireOwn(String loginId, Collection<String> permissions) {
        var missing = new HashSet<>(permissions);
        find(loginId).ifPresent(user -> user.rights().forEach(right -> missing.remove(right.permission())));
        if (!missing.isEmpty()) {
            throw Problem.of(PlatformError.NOT_YOURS_TO_GIVE, loginId + " does not have " + missing);
        }
    }

    @Override
    public void requireOwnRoles(String loginId, Collection<Role> roles) {
        if (roles.stream().anyMatch(Role::isSystem)) {
            if (!users.existsByLoginIdAndActiveTrueAndRolesSystemTrue(loginId)) {
                throw Problem.of(PlatformError.NOT_YOURS_TO_GIVE, loginId + " has no role of the system");
            }
            // Whoever has one has every right.
            return;
        }
        requireOwn(loginId, roles.stream().flatMap(role -> role.getPermissions().stream()).toList());
    }
}
