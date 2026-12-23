package dev.cargopilot.platform.service;

import dev.cargopilot.platform.dto.TokenResponse;

/** Signing in, staying signed in and signing out, for the users of the current company. The rules are in SignIn. */
public interface AuthService {
    /** An unknown company answers exactly like a wrong password. */
    void checkTenant(String tenant);

    TokenResponse login(String loginId, String password);

    TokenResponse refresh(String refreshToken);

    void logout(String refreshToken);

    /** Ends every session of the user: signing out everywhere, or an administrator who throws somebody out. */
    void logoutEverywhere(String loginId);
}
