package dev.cargopilot.catalog.adapter.in.web;

import dev.cargopilot.catalog.application.dto.administrator.SystemLoginRequest;
import dev.cargopilot.catalog.application.dto.administrator.SystemPasswordRequest;
import dev.cargopilot.catalog.application.dto.administrator.SystemRefreshRequest;
import dev.cargopilot.catalog.application.dto.administrator.SystemTokenResponse;
import dev.cargopilot.catalog.application.port.in.SystemAuthService;
import dev.cargopilot.common.web.Envelope;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/auth")
class SystemAuthController {
    private final SystemAuthService auth;

    SystemAuthController(SystemAuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    Envelope<SystemTokenResponse> login(@Valid @RequestBody SystemLoginRequest body) {
        return Envelope.of(auth.login(body.loginId(), body.password()));
    }

    @PostMapping("/refresh")
    Envelope<SystemTokenResponse> refresh(@Valid @RequestBody SystemRefreshRequest body) {
        return Envelope.of(auth.refresh(body.refreshToken()));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@Valid @RequestBody SystemRefreshRequest body) {
        auth.logout(body.refreshToken());
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void choosePassword(@Valid @RequestBody SystemPasswordRequest body) {
        auth.choosePassword(body.token(), body.password());
    }
}
