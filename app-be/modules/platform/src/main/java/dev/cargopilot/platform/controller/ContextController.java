package dev.cargopilot.platform.controller;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.service.ContextService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** What the frontend needs to draw the shell: who, which screens (named by the backend), which permissions. */
@RestController
class ContextController {
    private final ContextService context;

    ContextController(ContextService context) {
        this.context = context;
    }

    @GetMapping("/api/context")
    Envelope<ContextResponse> context(RequestContext caller) {
        return Envelope.of(context.contextOf(caller));
    }
}
