package dev.cargopilot.master.controller;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.PageQuery;
import dev.cargopilot.master.dto.PartnerRequest;
import dev.cargopilot.master.dto.PartnerResponse;
import dev.cargopilot.master.service.TradePartnerService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** HTTP only: paths, validation and permissions. */
@RestController
@RequestMapping("/api/partners")
class TradePartnerController {
    private final TradePartnerService partners;

    TradePartnerController(TradePartnerService partners) {
        this.partners = partners;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('partner:read')")
    public Envelope<List<PartnerResponse>> list(@Valid PageQuery query) {
        return partners.list(query);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('partner:read')")
    public Envelope<PartnerResponse> get(@PathVariable long id) {
        return Envelope.of(partners.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('partner:write')")
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<PartnerResponse> create(@Valid @RequestBody PartnerRequest body) {
        return Envelope.of(partners.create(body));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('partner:write')")
    public Envelope<PartnerResponse> update(@PathVariable long id, @Valid @RequestBody PartnerRequest body) {
        return Envelope.of(partners.update(id, body));
    }
}
