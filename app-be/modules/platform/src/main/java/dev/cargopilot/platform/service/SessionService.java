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

    /** The stored token, locked until the transaction ends. */
    Optional<RefreshToken> claim(String refreshToken);

    /** Spends a claimed token and issues the next one of its session. */
    TokenResponse renew(RefreshToken claimed);

    void revoke(UUID family);

    void revokeSessionOf(String refreshToken);
}
