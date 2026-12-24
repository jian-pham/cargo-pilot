package dev.cargopilot.platform.controller;

import dev.cargopilot.common.settings.ShortcutsChange;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.service.ShortcutService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Reading them is part of the context. */
@RestController
class ShortcutController {
    private final ShortcutService shortcuts;

    ShortcutController(ShortcutService shortcuts) {
        this.shortcuts = shortcuts;
    }

    @PutMapping("/api/settings/shortcuts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@Valid @RequestBody ShortcutsChange body, RequestContext caller) {
        shortcuts.keep(caller.loginId(), body.shortcuts());
    }
}
