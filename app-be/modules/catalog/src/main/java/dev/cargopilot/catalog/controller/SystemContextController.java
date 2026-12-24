package dev.cargopilot.catalog.controller;

import dev.cargopilot.catalog.dto.SystemContextResponse;
import dev.cargopilot.catalog.service.OwnShortcutService;
import dev.cargopilot.common.settings.ShortcutsChange;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Who the system administrator is, and their own keys. There are no permissions to name: each of them may do everything. */
@RestController
class SystemContextController {
    private final OwnShortcutService shortcuts;

    SystemContextController(OwnShortcutService shortcuts) {
        this.shortcuts = shortcuts;
    }

    @GetMapping("/api/system/context")
    Envelope<SystemContextResponse> context(RequestContext caller) {
        return Envelope.of(new SystemContextResponse(caller.loginId(), caller.displayName(), shortcuts.of(caller.loginId())));
    }

    @PutMapping("/api/system/shortcuts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@Valid @RequestBody ShortcutsChange body, RequestContext caller) {
        shortcuts.keep(caller.loginId(), body.shortcuts());
    }
}
