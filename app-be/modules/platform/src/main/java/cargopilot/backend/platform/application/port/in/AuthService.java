package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.platform.application.dto.signin.TokenResponse;

/** Signing in, staying signed in and signing out, for the users of the current company. The rules are in SignIn. */
public interface AuthService {
    /** An unknown company answers exactly like a wrong password. */
    void checkTenant(String tenant);

    /** The same for a link: an unknown company answers like an unknown link. */
    void checkTenantOfLink(String tenant);

    /** Spends a link. */
    void choosePassword(String link, String password);

    TokenResponse login(String loginId, String password);

    TokenResponse refresh(String refreshToken);

    void logout(String refreshToken);

    /** Ends every session of the user: signing out everywhere, or an administrator who throws somebody out. */
    void logoutEverywhere(String loginId);
}
