package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CustomerState;
import dev.cargopilot.catalog.entity.Customer;
import dev.cargopilot.catalog.repository.CustomerRepository;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.common.saving.Saving;
import org.springframework.stereotype.Component;

/** Suspending and activating a customer. What has to be true for it, the service asks before it touches the companies. */
@Component
class CustomerStateSave implements SaveSteps<Void, CustomerState, Customer> {
    private final CustomerRepository repository;
    private final AuditTrail audit;

    CustomerStateSave(CustomerRepository repository, AuditTrail audit) {
        this.repository = repository;
        this.audit = audit;
    }

    @Override
    public String name() {
        return "customer";
    }

    @Override
    public CustomerRepository repository() {
        return repository;
    }

    @Override
    public Object remember(Customer customer) {
        return AuditTrail.CustomerFacts.of(customer);
    }

    @Override
    public Customer create(Void nothing) {
        throw new UnsupportedOperationException("CustomerSave makes customers");
    }

    @Override
    public void change(Customer customer, CustomerState state) {
        if (state == CustomerState.ACTIVE) {
            customer.activate();
        } else {
            customer.suspend();
        }
    }

    @Override
    public void after(Saving<Customer> saving) {
        audit.add(saving.record().isActive() ? AuditAction.ACTIVATE_CUSTOMER : AuditAction.SUSPEND_CUSTOMER, null, saving.stored(AuditTrail.CustomerFacts.class),
                AuditTrail.CustomerFacts.of(saving.record()));
    }
}
