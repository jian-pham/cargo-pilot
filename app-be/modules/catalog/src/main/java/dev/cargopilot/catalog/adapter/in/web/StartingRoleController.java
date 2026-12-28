package dev.cargopilot.catalog.adapter.in.web;

import dev.cargopilot.catalog.application.dto.role.StartingRightsChange;
import dev.cargopilot.catalog.application.dto.role.StartingRightsResponse;
import dev.cargopilot.catalog.application.dto.role.StartingRoleResponse;
import dev.cargopilot.catalog.application.port.in.StartingRoleService;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/starting-roles")
class StartingRoleController {
    private final StartingRoleService roles;

    StartingRoleController(StartingRoleService roles) {
        this.roles = roles;
    }

    @GetMapping
    public Envelope<List<StartingRoleResponse>> list() {
        return Envelope.of(roles.list());
    }

    @GetMapping("/{code}/controls")
    public Envelope<StartingRightsResponse> rights(@PathVariable String code, RequestContext caller) {
        return Envelope.of(roles.rights(code, caller.locale()));
    }

    @PutMapping("/{code}/controls")
    public Envelope<StartingRightsResponse> change(@PathVariable String code, @Valid @RequestBody StartingRightsChange body, RequestContext caller) {
        return Envelope.of(roles.change(code, body, caller.locale()));
    }
}
