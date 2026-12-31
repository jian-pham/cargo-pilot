package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.security.port.PermissionLookup;
import cargopilot.backend.platform.domain.model.Role;
import java.util.Collection;
import java.util.Set;

/** What the users of the current company may do, and what they may therefore give to others. The package does not matter here. */
public interface RightsService extends PermissionLookup {
    /** Refuses unless the user has all of these. Else somebody who may change roles could raise their own rights. */
    void requireOwn(String loginId, Collection<String> permissions);

    /** The buttons and other controls that the roles of an active user hold. Without the rights that only follow from one of them. */
    Set<String> held(String loginId);

    /** The same as requireOwn for whole roles. A role of the system can only be given by somebody who has one. */
    void requireOwnRoles(String loginId, Collection<Role> roles);
}
