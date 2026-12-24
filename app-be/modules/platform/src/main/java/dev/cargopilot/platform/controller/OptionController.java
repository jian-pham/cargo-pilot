package dev.cargopilot.platform.controller;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.OptionChange;
import dev.cargopilot.platform.dto.OptionSubjectResponse;
import dev.cargopilot.platform.service.OptionService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** What a company sets for all its users. What counts on one screen in the end is answered by SettingController. */
@RestController
@RequestMapping("/api/options")
class OptionController {
    private final OptionService options;

    OptionController(OptionService options) {
        this.options = options;
    }

    @GetMapping
    Envelope<List<OptionSubjectResponse>> list(RequestContext caller) {
        return Envelope.of(options.list(caller));
    }

    @PutMapping("/{place}/{name}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void set(@PathVariable String place, @PathVariable String name, @Valid @RequestBody OptionChange body, RequestContext caller) {
        options.set(place, name, body, caller);
    }

    @DeleteMapping("/{place}/{name}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@PathVariable String place, @PathVariable String name, RequestContext caller) {
        options.reset(place, name, caller);
    }
}
