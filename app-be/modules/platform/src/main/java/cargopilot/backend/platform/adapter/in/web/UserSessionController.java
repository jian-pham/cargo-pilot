package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.platform.application.port.in.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** What an administrator may do to the sessions of others in their company. */
@RestController
class UserSessionController {
    private final AuthService auth;

    UserSessionController(AuthService auth) {
        this.auth = auth;
    }

    @DeleteMapping("/api/users/{loginId}/sessions")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revoke(@PathVariable String loginId) {
        auth.logoutEverywhere(loginId);
    }
}
