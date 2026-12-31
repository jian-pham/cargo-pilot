package cargopilot.backend.common.security.port;

import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

/**
 * What the current company says about a user today. The token says only who it is. The platform module supplies it, and it is
 * asked on every request, so that a right taken away is gone at the next one.
 */
public interface PermissionLookup {
    /** @param program the one whose screen has the control, or null when it belongs to none */
    record Right(String permission, String program) {}

    record SignedInUser(String office, ZoneId zone, List<Right> rights) {}

    /** Empty for a login that does not exist or is not active any more. */
    Optional<SignedInUser> find(String loginId);
}
