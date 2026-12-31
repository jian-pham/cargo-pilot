package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.tenant.LogicChange;
import cargopilot.backend.catalog.application.dto.tenant.TenantLogicResponse;
import cargopilot.backend.catalog.application.port.in.TenantLogicService;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/tenants/{code}/logic")
class TenantLogicController {
    private final TenantLogicService logic;

    TenantLogicController(TenantLogicService logic) {
        this.logic = logic;
    }

    @GetMapping
    public Envelope<TenantLogicResponse> logic(@PathVariable String code, RequestContext caller) {
        return Envelope.of(logic.logic(code, caller.locale()));
    }

    @PutMapping
    public Envelope<TenantLogicResponse> change(@PathVariable String code, @Valid @RequestBody LogicChange body, RequestContext caller) {
        return Envelope.of(logic.change(code, body, caller.locale()));
    }
}
