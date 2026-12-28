package dev.cargopilot.trial.adapter.in.web;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.dto.BillResponse;
import dev.cargopilot.trial.application.dto.BillStart;
import dev.cargopilot.trial.application.dto.CustomerChoice;
import dev.cargopilot.trial.application.port.in.BillService;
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

/** HTTP only: paths and validation. Who may call is in access-rules/trial.yml. */
@RestController
@RequestMapping("/api/trial-bills")
class BillController {
    private final BillService bills;

    BillController(BillService bills) {
        this.bills = bills;
    }

    @GetMapping
    public Envelope<List<BillResponse>> list(@Valid PageQuery query) {
        return Envelope.page(bills.list(query));
    }

    @GetMapping("/start")
    public Envelope<BillStart> start() {
        return Envelope.of(bills.start());
    }

    @GetMapping("/customers")
    public Envelope<List<CustomerChoice>> customers(@Valid PageQuery query) {
        return Envelope.page(bills.customers(query));
    }

    @GetMapping("/{id}")
    public Envelope<BillResponse> get(@PathVariable long id) {
        return Envelope.of(bills.get(id));
    }

    @GetMapping("/{id}/history")
    public Envelope<List<ChangeResponse>> history(@PathVariable long id, @Valid PageQuery query) {
        return Envelope.page(bills.history(id, query));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<BillResponse> create(@Valid @RequestBody BillRequest body) {
        return Envelope.of(bills.create(body));
    }

    @PutMapping("/{id}")
    public Envelope<BillResponse> update(@PathVariable long id, @Valid @RequestBody BillRequest body) {
        return Envelope.of(bills.update(id, body));
    }
}
