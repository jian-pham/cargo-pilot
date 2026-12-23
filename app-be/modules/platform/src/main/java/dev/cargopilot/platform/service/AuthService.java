package dev.cargopilot.platform.service;

import dev.cargopilot.platform.dto.TokenResponse;

/** Decides who may sign in and stay signed in. SessionService issues and revokes what follows from it. */
public interface AuthService {
    /** An unknown company answers exactly like a wrong password. */
    void checkTenant(String tenant);

    TokenResponse login(String loginId, String password);

    TokenResponse refresh(String refreshToken);

    void logout(String refreshToken);
}
