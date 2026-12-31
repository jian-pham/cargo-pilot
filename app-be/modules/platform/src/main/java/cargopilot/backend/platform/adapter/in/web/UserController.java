package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.signin.PasswordLinkResponse;
import cargopilot.backend.platform.application.dto.user.NewUser;
import cargopilot.backend.platform.application.dto.user.UserChange;
import cargopilot.backend.platform.application.dto.user.UserCreated;
import cargopilot.backend.platform.application.dto.user.UserLimitResponse;
import cargopilot.backend.platform.application.dto.user.UserResponse;
import cargopilot.backend.platform.application.port.in.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The users of the company. Their sessions are ended by UserSessionController. */
@RestController
@RequestMapping("/api")
class UserController {
    private final UserService users;

    UserController(UserService users) {
        this.users = users;
    }

    @GetMapping("/users")
    Envelope<List<UserResponse>> list(@Valid PageQuery query, @RequestParam(required = false) String office) {
        return Envelope.page(users.list(query, office));
    }

    @GetMapping("/user-limit")
    Envelope<UserLimitResponse> limit(RequestContext caller) {
        return Envelope.of(users.limit(caller));
    }

    @GetMapping("/users/{id}")
    Envelope<UserResponse> get(@PathVariable long id) {
        return Envelope.of(users.get(id));
    }

    @GetMapping("/users/{id}/history")
    Envelope<List<ChangeResponse>> history(@PathVariable long id, @Valid PageQuery query) {
        return Envelope.page(users.history(id, query));
    }

    @PostMapping("/users")
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<UserCreated> create(@Valid @RequestBody NewUser body, RequestContext caller) {
        return Envelope.of(users.create(body, caller));
    }

    @PutMapping("/users/{id}")
    Envelope<UserResponse> change(@PathVariable long id, @Valid @RequestBody UserChange body, RequestContext caller) {
        return Envelope.of(users.change(id, body, caller));
    }

    @PostMapping("/users/{id}/password-link")
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<PasswordLinkResponse> makeLink(@PathVariable long id, RequestContext caller) {
        return Envelope.of(users.makeLink(id, caller));
    }
}
