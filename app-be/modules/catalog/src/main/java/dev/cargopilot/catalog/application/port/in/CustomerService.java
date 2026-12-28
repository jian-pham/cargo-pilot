package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.catalog.application.dto.customer.CustomerChange;
import dev.cargopilot.catalog.application.dto.customer.CustomerChanges;
import dev.cargopilot.catalog.application.dto.customer.CustomerResponse;
import dev.cargopilot.catalog.application.dto.customer.NewCustomer;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import java.util.List;

/** Who signs the contracts. Each change is logged. */
public interface CustomerService {
    PageResult<CustomerResponse> list(PageQuery query);

    CustomerResponse get(long id);

    CustomerResponse create(NewCustomer body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    CustomerResponse update(long id, CustomerChange body);

    /** All of it or nothing. A refusal names every row that is in the way. Answers the added ones first, then the changed ones, in the order given. */
    List<CustomerResponse> save(CustomerChanges body);

    /** Suspends its active companies too: when this returns, none of them is served. */
    CustomerResponse suspend(long id);

    /** Its companies stay suspended until each is activated. */
    CustomerResponse activate(long id);
}
