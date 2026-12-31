package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.administrator.FirstAdministrator;
import cargopilot.backend.catalog.application.dto.administrator.PasswordLinkResponse;
import cargopilot.backend.catalog.application.port.in.FirstAdministratorService;
import cargopilot.backend.common.web.Envelope;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class FirstAdministratorController {
    private final FirstAdministratorService administrators;

    FirstAdministratorController(FirstAdministratorService administrators) {
        this.administrators = administrators;
    }

    @PostMapping("/api/system/tenants/{code}/first-administrator")
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<PasswordLinkResponse> makeLink(@PathVariable String code, @Valid @RequestBody FirstAdministrator body) {
        return Envelope.of(administrators.makeLink(code, body));
    }
}
