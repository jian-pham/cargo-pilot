package dev.cargopilot.trial.adapter.in.web;

import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.logic.LogicOptionView;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.trial.application.dto.DemoOrderChanges;
import dev.cargopilot.trial.application.dto.DemoOrderRequest;
import dev.cargopilot.trial.application.dto.DemoOrderResponse;
import dev.cargopilot.trial.application.port.in.DemoOrderService;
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
@RequestMapping("/api/demo-orders")
class DemoOrderController {
    private final DemoOrderService orders;

    DemoOrderController(DemoOrderService orders) {
        this.orders = orders;
    }

    @GetMapping
    public Envelope<List<DemoOrderResponse>> list(@Valid PageQuery query) {
        return Envelope.page(orders.list(query));
    }

    @GetMapping("/options")
    public Envelope<List<LogicOptionView>> options(RequestContext caller) {
        return Envelope.of(orders.options(caller.locale()));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<DemoOrderResponse> create(@Valid @RequestBody DemoOrderRequest body) {
        return Envelope.of(orders.create(body));
    }

    @PostMapping("/changes")
    @Once
    public Envelope<List<DemoOrderResponse>> save(@Valid @RequestBody DemoOrderChanges body) {
        return Envelope.of(orders.save(body));
    }

    @PutMapping("/{id}")
    public Envelope<DemoOrderResponse> update(@PathVariable long id, @Valid @RequestBody DemoOrderRequest body) {
        return Envelope.of(orders.update(id, body));
    }
}
