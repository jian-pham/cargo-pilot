package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.settings.AnimationsChange;
import cargopilot.backend.common.settings.ShortcutsChange;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.port.in.OwnSettingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** What users set for themselves in the whole application. Reading it is part of the context. */
@RestController
class OwnSettingController {
    private final OwnSettingService settings;

    OwnSettingController(OwnSettingService settings) {
        this.settings = settings;
    }

    @PutMapping("/api/settings/shortcuts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@Valid @RequestBody ShortcutsChange body, RequestContext caller) {
        settings.keepShortcuts(caller.loginId(), body.shortcuts());
    }

    @PutMapping("/api/settings/animations")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@Valid @RequestBody AnimationsChange body, RequestContext caller) {
        settings.keepAnimations(caller.loginId(), body.animations());
    }
}
