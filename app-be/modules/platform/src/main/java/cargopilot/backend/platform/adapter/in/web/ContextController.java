package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.menu.ContextResponse;
import cargopilot.backend.platform.application.port.in.ContextService;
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
