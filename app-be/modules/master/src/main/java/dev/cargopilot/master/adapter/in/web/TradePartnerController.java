package dev.cargopilot.master.adapter.in.web;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.master.application.dto.PartnerFilter;
import dev.cargopilot.master.application.dto.PartnerRequest;
import dev.cargopilot.master.application.dto.PartnerResponse;
import dev.cargopilot.master.application.port.in.TradePartnerService;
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

/** HTTP only: paths and validation. Who may call is in access-rules/master.yml. */
@RestController
@RequestMapping("/api/partners")
class TradePartnerController {
    private final TradePartnerService partners;

    TradePartnerController(TradePartnerService partners) {
        this.partners = partners;
    }

    @GetMapping
    public Envelope<List<PartnerResponse>> list(@Valid PageQuery query, @Valid PartnerFilter filter) {
        return Envelope.page(partners.list(query, filter));
    }

    @GetMapping("/{id}")
    public Envelope<PartnerResponse> get(@PathVariable long id) {
        return Envelope.of(partners.get(id));
    }

    @GetMapping("/{id}/history")
    public Envelope<List<ChangeResponse>> history(@PathVariable long id, @Valid PageQuery query) {
        return Envelope.page(partners.history(id, query));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<PartnerResponse> create(@Valid @RequestBody PartnerRequest body) {
        return Envelope.of(partners.create(body));
    }

    @PutMapping("/{id}")
    public Envelope<PartnerResponse> update(@PathVariable long id, @Valid @RequestBody PartnerRequest body) {
        return Envelope.of(partners.update(id, body));
    }
}
