package cargopilot.backend.trial.adapter.in.web;

import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.trial.application.dto.DemoOrderChanges;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.port.in.DemoOrderService;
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
import org.springframework.web.bind.annotation.RequestParam;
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

    /** @param version that the user saw. The key of {@link Once} gives back an answer that was lost, where the version would only refuse */
    @PostMapping("/{id}/confirm")
    @Once
    public Envelope<DemoOrderResponse> confirm(@PathVariable long id, @RequestParam int version) {
        return Envelope.of(orders.confirm(id, version));
    }

    @PostMapping("/{id}/issue")
    @Once
    public Envelope<DemoOrderResponse> issue(@PathVariable long id, @RequestParam int version) {
        return Envelope.of(orders.issue(id, version));
    }

    @PostMapping("/{id}/cancel")
    @Once
    public Envelope<DemoOrderResponse> cancel(@PathVariable long id, @RequestParam int version) {
        return Envelope.of(orders.cancel(id, version));
    }

    /** @param version that the user saw */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, @RequestParam int version) {
        orders.delete(id, version);
    }
}
