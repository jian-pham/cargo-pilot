package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.SystemTokenResponse;

/** Signing in, staying signed in and signing out, for system administrators. The rules are in SignIn. */
public interface SystemAuthService {
    SystemTokenResponse login(String loginId, String password);

    SystemTokenResponse refresh(String refreshToken);

    void logout(String refreshToken);

    /** Spends a link. */
    void choosePassword(String link, String password);
}
