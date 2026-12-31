package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.port.in.StandardMenuService;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.platform.api.MenuChange;
import cargopilot.backend.platform.api.MenuChanges;
import cargopilot.backend.platform.api.MenuEntry;
import cargopilot.backend.platform.api.MenuKind;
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

@RestController
@RequestMapping("/api/system/menu")
class StandardMenuController {
    private final StandardMenuService menu;

    StandardMenuController(StandardMenuService menu) {
        this.menu = menu;
    }

    @GetMapping
    public Envelope<List<MenuEntry>> entries() {
        return Envelope.of(menu.entries());
    }

    @PostMapping("/changes")
    @Once
    public Envelope<List<MenuEntry>> save(@Valid @RequestBody MenuChanges body) {
        return Envelope.of(menu.save(body));
    }

    @PutMapping("/{kind}/{code}")
    public Envelope<MenuEntry> change(@PathVariable MenuKind kind, @PathVariable String code, @Valid @RequestBody MenuChange body) {
        return Envelope.of(menu.change(kind, code, body));
    }

    @DeleteMapping("/{kind}/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable MenuKind kind, @PathVariable String code) {
        menu.remove(kind, code);
    }
}
