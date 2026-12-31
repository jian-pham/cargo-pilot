package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.administrator.SystemTokenResponse;

/** Signing in, staying signed in and signing out, for system administrators. The rules are in SignIn. */
public interface SystemAuthService {
    SystemTokenResponse login(String loginId, String password);

    SystemTokenResponse refresh(String refreshToken);

    void logout(String refreshToken);

    /** Spends a link. */
    void choosePassword(String link, String password);
}
