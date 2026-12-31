package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.office.NewOffice;
import cargopilot.backend.platform.application.dto.office.OfficeChange;
import cargopilot.backend.platform.application.dto.office.OfficeDetailResponse;
import cargopilot.backend.platform.application.port.in.OfficeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/offices")
class OfficeController {
    private final OfficeService offices;

    OfficeController(OfficeService offices) {
        this.offices = offices;
    }

    @GetMapping
    Envelope<List<OfficeDetailResponse>> list(@Valid PageQuery query) {
        return Envelope.page(offices.list(query));
    }

    @GetMapping("/{id}")
    Envelope<OfficeDetailResponse> get(@PathVariable long id) {
        return Envelope.of(offices.get(id));
    }

    @GetMapping("/{id}/history")
    Envelope<List<ChangeResponse>> history(@PathVariable long id, @Valid PageQuery query) {
        return Envelope.page(offices.history(id, query));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    Envelope<OfficeDetailResponse> create(@Valid @RequestBody NewOffice body, RequestContext caller) {
        return Envelope.of(offices.create(body, caller));
    }

    @PutMapping("/{id}")
    Envelope<OfficeDetailResponse> change(@PathVariable long id, @Valid @RequestBody OfficeChange body, RequestContext caller) {
        return Envelope.of(offices.change(id, body, caller));
    }
}
