package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.administrator.AdministratorChange;
import cargopilot.backend.catalog.application.dto.administrator.AdministratorChanges;
import cargopilot.backend.catalog.application.dto.administrator.AdministratorCreated;
import cargopilot.backend.catalog.application.dto.administrator.AdministratorResponse;
import cargopilot.backend.catalog.application.dto.administrator.AdministratorsSaved;
import cargopilot.backend.catalog.application.dto.administrator.NewAdministrator;
import cargopilot.backend.catalog.application.dto.administrator.PasswordLinkResponse;
import cargopilot.backend.catalog.application.port.in.AdministratorService;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/administrators")
class AdministratorController {
    private final AdministratorService administrators;

    AdministratorController(AdministratorService administrators) {
        this.administrators = administrators;
    }

    @GetMapping
    Envelope<List<AdministratorResponse>> list(@Valid PageQuery query) {
        return Envelope.page(administrators.list(query));
    }

    @GetMapping("/{id}")
    Envelope<AdministratorResponse> get(@PathVariable long id) {
        return Envelope.of(administrators.get(id));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<AdministratorCreated> create(@Valid @RequestBody NewAdministrator body, RequestContext caller) {
        return Envelope.of(administrators.create(body, caller.loginId()));
    }

    @PostMapping("/changes")
    @Once
    Envelope<AdministratorsSaved> save(@Valid @RequestBody AdministratorChanges body, RequestContext caller) {
        return Envelope.of(administrators.save(body, caller.loginId()));
    }

    @PutMapping("/{id}")
    Envelope<AdministratorResponse> change(@PathVariable long id, @Valid @RequestBody AdministratorChange body, RequestContext caller) {
        return Envelope.of(administrators.change(id, body, caller.loginId()));
    }

    @PostMapping("/{id}/password-link")
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<PasswordLinkResponse> makeLink(@PathVariable long id) {
        return Envelope.of(administrators.makeLink(id));
    }
}
