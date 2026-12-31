package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.role.NewRole;
import cargopilot.backend.platform.application.dto.role.RoleChange;
import cargopilot.backend.platform.application.dto.role.RoleControlsChange;
import cargopilot.backend.platform.application.dto.role.RoleControlsResponse;
import cargopilot.backend.platform.application.dto.role.RoleResponse;
import cargopilot.backend.platform.application.port.in.RoleService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The roles of the company, and what each may do on each screen. */
@RestController
@RequestMapping("/api/roles")
class RoleController {
    private final RoleService roles;

    RoleController(RoleService roles) {
        this.roles = roles;
    }

    @GetMapping
    Envelope<List<RoleResponse>> list(@Valid PageQuery query) {
        return Envelope.page(roles.list(query));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<RoleControlsResponse> create(@Valid @RequestBody NewRole body, RequestContext caller) {
        return Envelope.of(roles.create(body, caller));
    }

    @PutMapping("/{id}")
    Envelope<RoleResponse> rename(@PathVariable long id, @Valid @RequestBody RoleChange body, RequestContext caller) {
        return Envelope.of(roles.rename(id, body, caller));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id, RequestContext caller) {
        roles.delete(id, caller);
    }

    @GetMapping("/{id}/controls")
    Envelope<RoleControlsResponse> controls(@PathVariable long id, RequestContext caller) {
        return Envelope.of(roles.controls(id, caller));
    }

    @PutMapping("/{id}/controls")
    Envelope<RoleControlsResponse> changeControls(@PathVariable long id, @Valid @RequestBody RoleControlsChange body, RequestContext caller) {
        return Envelope.of(roles.changeControls(id, body, caller));
    }
}
