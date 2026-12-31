package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.administrator.SystemContextResponse;
import cargopilot.backend.catalog.application.port.in.SystemSettingService;
import cargopilot.backend.common.settings.AnimationsChange;
import cargopilot.backend.common.settings.ShortcutsChange;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Who the system administrator is, and what they set for themselves. There are no permissions to name: each of them may do everything. */
@RestController
class SystemContextController {
    private final SystemSettingService settings;

    SystemContextController(SystemSettingService settings) {
        this.settings = settings;
    }

    @GetMapping("/api/system/context")
    Envelope<SystemContextResponse> context(RequestContext caller) {
        var own = settings.of(caller.loginId());
        return Envelope.of(new SystemContextResponse(caller.loginId(), caller.displayName(), own.shortcuts(), own.animations()));
    }

    @PutMapping("/api/system/shortcuts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@Valid @RequestBody ShortcutsChange body, RequestContext caller) {
        settings.keepShortcuts(caller.loginId(), body.shortcuts());
    }

    @PutMapping("/api/system/animations")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@Valid @RequestBody AnimationsChange body, RequestContext caller) {
        settings.keepAnimations(caller.loginId(), body.animations());
    }
}
