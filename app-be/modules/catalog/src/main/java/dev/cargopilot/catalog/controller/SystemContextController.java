package dev.cargopilot.catalog.controller;

import dev.cargopilot.catalog.dto.SystemContextResponse;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Who the system administrator is. There are no permissions to name: each of them may do everything. */
@RestController
class SystemContextController {
    @GetMapping("/api/system/context")
    Envelope<SystemContextResponse> context(RequestContext caller) {
        return Envelope.of(new SystemContextResponse(caller.loginId(), caller.displayName()));
    }
}
