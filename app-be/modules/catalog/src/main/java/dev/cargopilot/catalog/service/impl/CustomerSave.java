package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.dto.ChangedCustomer;
import dev.cargopilot.catalog.dto.NewCustomer;
import dev.cargopilot.catalog.entity.Customer;
import dev.cargopilot.catalog.repository.CustomerRepository;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.saving.SavingTable;
import dev.cargopilot.common.saving.TableSteps;
import org.springframework.stereotype.Component;

@Component
class CustomerSave implements TableSteps<NewCustomer, ChangedCustomer, Customer> {
    private final CustomerRepository repository;
    private final AuditTrail audit;

    CustomerSave(CustomerRepository repository, AuditTrail audit) {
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
        audit.add(saving.added() ? AuditAction.CREATE_CUSTOMER : AuditAction.CHANGE_CUSTOMER, null, saving.stored(AuditTrail.CustomerFacts.class),
                AuditTrail.CustomerFacts.of(saving.record()));
    }
}
