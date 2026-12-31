package cargopilot.backend.platform.application.service.role;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.application.dto.user.UserRight;
import cargopilot.backend.platform.application.port.in.RightsService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.domain.error.PlatformError;
import cargopilot.backend.platform.domain.model.Role;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Without a transaction of its own: the lookup is one statement on every request, and beginning and ending one would be two more. */
@Service
class RightsServiceImpl implements RightsService {
    private final AppUserStore users;
    private final Controls controls;

    RightsServiceImpl(AppUserStore users, Controls controls) {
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
        var off = controls.takenOff();
        rights.removeIf(right -> off.contains(right.permission()));
        var had = rights.stream().map(Right::permission).collect(Collectors.toSet());
        controls.following(had).stream().filter(right -> had.add(right.permission())).forEach(rights::add);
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
    public Set<String> held(String loginId) {
        var held = users.findRights(loginId).stream().map(UserRight::permission).filter(Objects::nonNull).collect(Collectors.toCollection(HashSet::new));
        added(loginId).forEach(right -> held.add(right.permission()));
        held.removeAll(controls.takenOff());
        return held;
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
