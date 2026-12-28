package dev.cargopilot.platform.adapter.in.web;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.option.ColumnsChange;
import dev.cargopilot.platform.application.dto.option.SettingsResponse;
import dev.cargopilot.platform.application.port.in.SettingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings/{place}")
class SettingController {
    private final SettingService settings;

    SettingController(SettingService settings) {
        this.settings = settings;
    }

    @GetMapping
    Envelope<SettingsResponse> get(@PathVariable String place, RequestContext caller) {
        return Envelope.of(settings.of(place, caller));
    }

    @PutMapping("/own-columns")
    Envelope<SettingsResponse> arrange(@PathVariable String place, @Valid @RequestBody ColumnsChange body, RequestContext caller) {
        return Envelope.of(settings.arrange(place, body, caller));
    }

    @DeleteMapping("/own-columns")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void forget(@PathVariable String place, RequestContext caller) {
        settings.forget(place, caller);
    }
}
