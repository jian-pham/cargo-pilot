package dev.cargopilot.platform.service;

import dev.cargopilot.platform.dto.TokenResponse;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.entity.RefreshToken;
import java.util.Optional;
import java.util.UUID;

/**
 * The only place that issues tokens and ends sessions. A session is a refresh token family. It decides nothing
 * about who may sign in: AuthService does, in whose transaction this always runs.
 */
public interface SessionService {
    TokenResponse open(AppUser user);

    /** The stored token. Its user is locked until the transaction ends, so nothing else renews or revokes their sessions meanwhile. */
    Optional<RefreshToken> claim(String refreshToken);

    /** Spends a claimed token and issues the next one of its session. */
    TokenResponse renew(RefreshToken claimed);

    /**
     * Ends the session of a claimed token at once. Refused as unavailable when its access tokens could not be stopped;
     * then it still cannot be renewed, and calling again completes it.
     */
    void revoke(UUID family);

    /** The same for every session of the user. */
    void revokeAllOf(AppUser user);
}
