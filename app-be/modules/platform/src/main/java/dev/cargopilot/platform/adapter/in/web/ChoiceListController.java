package dev.cargopilot.platform.adapter.in.web;

import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.choice.ChoiceChanges;
import dev.cargopilot.platform.application.dto.choice.ChoiceListResponse;
import dev.cargopilot.platform.application.dto.choice.ChoiceResponse;
import dev.cargopilot.platform.application.port.in.ChoiceListService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The choice lists, for the administrator of the company. A form gets its choices from SettingController. */
@RestController
@RequestMapping("/api/choice-lists")
class ChoiceListController {
    private final ChoiceListService lists;

    ChoiceListController(ChoiceListService lists) {
        this.lists = lists;
    }

    @GetMapping
    Envelope<List<ChoiceListResponse>> list(RequestContext caller) {
        return Envelope.of(lists.list(caller));
    }

    @GetMapping("/{list}/choices")
    Envelope<List<ChoiceResponse>> choices(@PathVariable String list, RequestContext caller) {
        return Envelope.of(lists.choices(list, caller));
    }

    @PostMapping("/{list}/changes")
    @Once
    Envelope<List<ChoiceResponse>> save(@PathVariable String list, @Valid @RequestBody ChoiceChanges body, RequestContext caller) {
        return Envelope.of(lists.save(list, body, caller));
    }
}
