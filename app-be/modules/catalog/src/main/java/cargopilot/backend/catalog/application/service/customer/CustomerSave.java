package cargopilot.backend.catalog.application.service.customer;

import cargopilot.backend.catalog.application.dto.customer.ChangedCustomer;
import cargopilot.backend.catalog.application.dto.customer.NewCustomer;
import cargopilot.backend.catalog.application.port.out.CustomerStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Customer;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.TableSteps;
import org.springframework.stereotype.Component;

@Component
class CustomerSave implements TableSteps<NewCustomer, ChangedCustomer, Customer> {
    private final CustomerStore repository;
    private final AuditTrail audit;

    CustomerSave(CustomerStore repository, AuditTrail audit) {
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
    public Customer create(NewCustomer body) {
        return new Customer(body.code(), TextCleaner.clean(body.name()), TextCleaner.clean(body.contact()));
    }

    @Override
    public void change(Customer customer, ChangedCustomer body) {
        customer.rename(TextCleaner.clean(body.name()), TextCleaner.clean(body.contact()));
    }

    @Override
    public void checkTable(SavingTable<NewCustomer, ChangedCustomer, Customer> table) {
        table.requireFree("code", NewCustomer::code, repository.findCodes(table.added().stream().map(row -> row.sent().code()).toList()));
    }

    @Override
    public void after(Saving<Customer> saving) {
        audit.add(saving.added() ? AuditAction.CREATE_CUSTOMER : AuditAction.CHANGE_CUSTOMER, null, saving.stored(CustomerFacts.class),
                CustomerFacts.of(saving.record()));
    }
}
