package dev.cargopilot.platform.service;

import dev.cargopilot.common.security.PermissionLookup;
import dev.cargopilot.platform.entity.Role;
import java.util.Collection;

/** What the users of the current company may do, and what they may therefore give to others. The package does not matter here. */
public interface RightsService extends PermissionLookup {
    /** Refuses unless the user has all of these. Else somebody who may change roles could raise their own rights. */
    void requireOwn(String loginId, Collection<String> permissions);

    /** The same for whole roles. A role of the system can only be given by somebody who has one. */
    void requireOwnRoles(String loginId, Collection<Role> roles);
}
