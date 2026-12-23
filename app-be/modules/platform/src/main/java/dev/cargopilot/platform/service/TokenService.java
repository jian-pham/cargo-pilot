package dev.cargopilot.platform.service;

import dev.cargopilot.platform.api.AccessToken;
import dev.cargopilot.platform.entity.AppUser;
import java.util.UUID;

/** The only place that signs access tokens. */
public interface TokenService {
    /** For a user of the current company. */
    AccessToken issue(AppUser user, UUID session);
}
