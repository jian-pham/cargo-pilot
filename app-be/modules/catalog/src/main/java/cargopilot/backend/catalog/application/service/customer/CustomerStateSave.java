package cargopilot.backend.catalog.application.service.customer;

import cargopilot.backend.catalog.application.port.out.CustomerStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Customer;
import cargopilot.backend.catalog.domain.model.CustomerState;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import org.springframework.stereotype.Component;

/** Suspending and activating a customer. What has to be true for it, the service asks before it touches the companies. */
@Component
class CustomerStateSave implements SaveSteps<Void, CustomerState, Customer> {
    private final CustomerStore repository;
    private final AuditTrail audit;

    CustomerStateSave(CustomerStore repository, AuditTrail audit) {
        this.repository = repository;
        this.audit = audit;
    }

    @Override
    public String name() {
        return "customer";
    }

    @Override
    public CustomerStore repository() {
        return repository;
    }

    @Override
    public Object remember(Customer customer) {
        return CustomerFacts.of(customer);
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
        audit.add(saving.record().isActive() ? AuditAction.ACTIVATE_CUSTOMER : AuditAction.SUSPEND_CUSTOMER, null, saving.stored(CustomerFacts.class),
                CustomerFacts.of(saving.record()));
    }
}
