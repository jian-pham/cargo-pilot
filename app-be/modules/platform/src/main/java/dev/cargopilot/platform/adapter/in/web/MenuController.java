package dev.cargopilot.platform.adapter.in.web;

import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuChange;
import dev.cargopilot.platform.api.MenuChanges;
import dev.cargopilot.platform.api.MenuEntry;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.application.dto.menu.BoughtProgramResponse;
import dev.cargopilot.platform.application.port.in.MenuService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The menu of the company, for its administrator. */
@RestController
@RequestMapping("/api")
class MenuController {
    private final MenuService menu;

    MenuController(MenuService menu) {
        this.menu = menu;
    }

    @GetMapping("/menu")
    Envelope<List<MenuEntry>> entries() {
        return Envelope.of(menu.entries());
    }

    @PostMapping("/menu/changes")
    @Once
    Envelope<List<MenuEntry>> save(@Valid @RequestBody MenuChanges body, RequestContext caller) {
        return Envelope.of(menu.save(body, caller));
    }

    @PutMapping("/menu/{kind}/{code}")
    Envelope<MenuEntry> change(@PathVariable MenuKind kind, @PathVariable String code, @Valid @RequestBody MenuChange body, RequestContext caller) {
        return Envelope.of(menu.change(kind, code, body, caller));
    }

    @DeleteMapping("/menu/{kind}/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable MenuKind kind, @PathVariable String code, RequestContext caller) {
        menu.remove(kind, code, caller);
    }

    @DeleteMapping("/menu")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeAll(RequestContext caller) {
        menu.removeAll(caller);
    }

    @GetMapping("/programs")
    Envelope<List<BoughtProgramResponse>> programs(RequestContext caller) {
        return Envelope.of(menu.programs(caller));
    }
}
