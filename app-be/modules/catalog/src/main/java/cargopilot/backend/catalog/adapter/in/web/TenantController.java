package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.subscription.NewSubscription;
import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.dto.tenant.NewTenant;
import cargopilot.backend.catalog.application.dto.tenant.TenantChange;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.dto.tenant.TenantRow;
import cargopilot.backend.catalog.application.port.in.SubscriptionService;
import cargopilot.backend.catalog.application.port.in.TenantService;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The path has the code of the company, which never changes. */
@RestController
@RequestMapping("/api/system/tenants")
class TenantController {
    private final TenantService tenants;
    private final SubscriptionService subscriptions;

    TenantController(TenantService tenants, SubscriptionService subscriptions) {
        this.tenants = tenants;
        this.subscriptions = subscriptions;
    }

    @GetMapping
    public Envelope<List<TenantRow>> list(@Valid PageQuery query, @RequestParam(required = false) TenantState state,
            @RequestParam(required = false) String customer) {
        return Envelope.page(tenants.list(query, state, customer));
    }

    @GetMapping("/{code}")
    public Envelope<TenantResponse> get(@PathVariable String code) {
        return Envelope.of(tenants.get(code));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<TenantResponse> register(@Valid @RequestBody NewTenant body) {
        return Envelope.of(tenants.register(body));
    }

    @PutMapping("/{code}")
    public Envelope<TenantResponse> change(@PathVariable String code, @Valid @RequestBody TenantChange body) {
        return Envelope.of(tenants.change(code, body));
    }

    @PostMapping("/connection-test")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void testConnection(@Valid @RequestBody DatabaseConnection body) {
        tenants.testConnection(body);
    }

    @PutMapping("/{code}/connection")
    public Envelope<TenantResponse> changeConnection(@PathVariable String code, @Valid @RequestBody DatabaseConnection body) {
        return Envelope.of(tenants.changeConnection(code, body));
    }

    @PostMapping("/{code}/activate")
    public Envelope<TenantResponse> activate(@PathVariable String code) {
        return Envelope.of(tenants.activate(code));
    }

    @PostMapping("/{code}/suspend")
    public Envelope<TenantResponse> suspend(@PathVariable String code) {
        return Envelope.of(tenants.suspend(code));
    }

    @PostMapping("/{code}/subscriptions")
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<TenantResponse> subscribe(@PathVariable String code, @Valid @RequestBody NewSubscription body) {
        return Envelope.of(subscriptions.add(code, body));
    }
}
