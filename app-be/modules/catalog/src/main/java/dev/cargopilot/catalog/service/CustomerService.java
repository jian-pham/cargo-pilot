package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.CustomerChange;
import dev.cargopilot.catalog.dto.CustomerResponse;
import dev.cargopilot.catalog.dto.NewCustomer;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;

/** Who signs the contracts. Each change is logged. */
public interface CustomerService {
    PageResult<CustomerResponse> list(PageQuery query);

    CustomerResponse get(long id);

    CustomerResponse create(NewCustomer body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    CustomerResponse update(long id, CustomerChange body);

    /** Suspends its active companies too: when this returns, none of them is served. */
    CustomerResponse suspend(long id);

    /** Its companies stay suspended until each is activated. */
    CustomerResponse activate(long id);
}
