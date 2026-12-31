package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.platform.api.AccessToken;
import cargopilot.backend.platform.domain.model.AppUser;
import java.util.UUID;

/** The only place that signs access tokens. */
public interface TokenService {
    /** For a user of the current company. */
    AccessToken issue(AppUser user, UUID session);
}
