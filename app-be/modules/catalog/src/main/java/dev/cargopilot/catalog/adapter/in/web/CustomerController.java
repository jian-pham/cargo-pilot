package dev.cargopilot.catalog.adapter.in.web;

import dev.cargopilot.catalog.application.dto.customer.CustomerChange;
import dev.cargopilot.catalog.application.dto.customer.CustomerChanges;
import dev.cargopilot.catalog.application.dto.customer.CustomerResponse;
import dev.cargopilot.catalog.application.dto.customer.NewCustomer;
import dev.cargopilot.catalog.application.port.in.CustomerService;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.web.Envelope;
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

/** For system administrators, like every controller here: access-rules/catalog.yml. */
@RestController
@RequestMapping("/api/system/customers")
class CustomerController {
    private final CustomerService customers;

    CustomerController(CustomerService customers) {
        this.customers = customers;
    }

    @GetMapping
    public Envelope<List<CustomerResponse>> list(@Valid PageQuery query) {
        return Envelope.page(customers.list(query));
    }

    @GetMapping("/{id}")
    public Envelope<CustomerResponse> get(@PathVariable long id) {
        return Envelope.of(customers.get(id));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<CustomerResponse> create(@Valid @RequestBody NewCustomer body) {
        return Envelope.of(customers.create(body));
    }

    @PostMapping("/changes")
    @Once
    public Envelope<List<CustomerResponse>> save(@Valid @RequestBody CustomerChanges body) {
        return Envelope.of(customers.save(body));
    }

    @PutMapping("/{id}")
    public Envelope<CustomerResponse> update(@PathVariable long id, @Valid @RequestBody CustomerChange body) {
        return Envelope.of(customers.update(id, body));
    }

    @PostMapping("/{id}/suspend")
    public Envelope<CustomerResponse> suspend(@PathVariable long id) {
        return Envelope.of(customers.suspend(id));
    }

    @PostMapping("/{id}/activate")
    public Envelope<CustomerResponse> activate(@PathVariable long id) {
        return Envelope.of(customers.activate(id));
    }
}
