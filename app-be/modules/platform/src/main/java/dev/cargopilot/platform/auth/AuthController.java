package dev.cargopilot.platform.auth;

import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.web.Envelope;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
class AuthController {
    record LoginRequest(@NotBlank String tenant, @NotBlank String loginId, @NotBlank @Size(max = 72) String password) {}

    record RefreshRequest(@NotBlank String tenant, @NotBlank String refreshToken) {}

    record TokenResponse(String accessToken, long expiresIn, String refreshToken, String displayName) {}

    private final TokenService tokens;

    AuthController(TokenService tokens) {
        this.tokens = tokens;
    }

    @PostMapping("/login")
    Envelope<TokenResponse> login(@Valid @RequestBody LoginRequest body) {
        tokens.checkTenant(body.tenant());
        return Envelope.of(TenantContext.call(body.tenant(), () -> tokens.login(body.loginId(), body.password())));
    }

    @PostMapping("/refresh")
    Envelope<TokenResponse> refresh(@Valid @RequestBody RefreshRequest body) {
        tokens.checkTenant(body.tenant());
        return Envelope.of(TenantContext.call(body.tenant(), () -> tokens.refresh(body.refreshToken())));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@Valid @RequestBody RefreshRequest body) {
        tokens.checkTenant(body.tenant());
        TenantContext.call(body.tenant(), () -> {
            tokens.logout(body.refreshToken());
            return null;
        });
    }
}
