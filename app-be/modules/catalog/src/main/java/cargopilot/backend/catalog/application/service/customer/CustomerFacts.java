package cargopilot.backend.catalog.application.service.customer;

import cargopilot.backend.catalog.domain.model.Customer;

/** A customer as the audit log has it. */
record CustomerFacts(String code, String name, String contact, String state) {
    static CustomerFacts of(Customer c) {
        return new CustomerFacts(c.getCode(), c.getName(), c.getContact(), c.getState().name());
    }
}
