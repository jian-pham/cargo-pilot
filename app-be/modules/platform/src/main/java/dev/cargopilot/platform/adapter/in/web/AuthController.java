package dev.cargopilot.platform.adapter.in.web;

import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.signin.LoginRequest;
import dev.cargopilot.platform.application.dto.signin.PasswordLinkRequest;
import dev.cargopilot.platform.application.dto.signin.RefreshRequest;
import dev.cargopilot.platform.application.dto.signin.TokenResponse;
import dev.cargopilot.platform.application.port.in.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
class AuthController {
    private final AuthService auth;

    AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    Envelope<TokenResponse> login(@Valid @RequestBody LoginRequest body) {
        auth.checkTenant(body.tenant());
        return Envelope.of(TenantContext.call(body.tenant(), () -> auth.login(body.loginId(), body.password())));
    }

    @PostMapping("/refresh")
    Envelope<TokenResponse> refresh(@Valid @RequestBody RefreshRequest body) {
        auth.checkTenant(body.tenant());
        return Envelope.of(TenantContext.call(body.tenant(), () -> auth.refresh(body.refreshToken())));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@Valid @RequestBody RefreshRequest body) {
        auth.checkTenant(body.tenant());
        TenantContext.call(body.tenant(), () -> {
            auth.logout(body.refreshToken());
            return null;
        });
    }

    @PostMapping("/password-link")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void choosePassword(@Valid @RequestBody PasswordLinkRequest body) {
        auth.checkTenantOfLink(body.tenant());
        TenantContext.call(body.tenant(), () -> {
            auth.choosePassword(body.token(), body.password());
            return null;
        });
    }

    /** Takes the access token, not a refresh token: it is about the user, not about one session. */
    @PostMapping("/logout-everywhere")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logoutEverywhere(RequestContext caller) {
        auth.logoutEverywhere(caller.loginId());
    }
}
