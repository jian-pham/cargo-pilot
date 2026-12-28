package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.constant.CustomerState;
import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.dto.ChangedCustomer;
import dev.cargopilot.catalog.dto.CustomerChange;
import dev.cargopilot.catalog.dto.CustomerChanges;
import dev.cargopilot.catalog.dto.CustomerResponse;
import dev.cargopilot.catalog.dto.NewCustomer;
import dev.cargopilot.catalog.dto.TenantCount;
import dev.cargopilot.catalog.entity.Customer;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.mapper.CustomerMapper;
import dev.cargopilot.catalog.repository.CustomerRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.catalog.service.CustomerService;
import dev.cargopilot.catalog.service.TenantService;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.saving.TableChanges;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class CustomerServiceImpl implements CustomerService {
    private static final Sort BY_CODE = Sort.by("code");

    private final CustomerRepository customers;
    private final TenantRepository tenants;
    private final TenantService serving;
    private final AuditTrail audit;
    private final CustomerMapper mapper;
    private final Saves saves;
    private final CustomerSave steps;
    private final CustomerStateSave states;
    private final TransactionTemplate tx;

    CustomerServiceImpl(CustomerRepository customers, TenantRepository tenants, TenantService serving, AuditTrail audit, CustomerMapper mapper,
            Saves saves, CustomerSave steps, CustomerStateSave states, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.customers = customers;
        this.tenants = tenants;
        this.serving = serving;
        this.audit = audit;
        this.mapper = mapper;
        this.saves = saves;
        this.steps = steps;
        this.states = states;
        this.tx = new TransactionTemplate(transactions);
    }

    @Override
    @Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
    public PageResult<CustomerResponse> list(PageQuery query) {
        var found = customers.search(query.like(), query.toPageable(BY_CODE));
        var counts = counts(found.map(Customer::getId).getContent());
        return PageResult.of(query, found, customer -> mapper.toResponse(customer, counts.getOrDefault(customer.getId(), 0L)));
    }

    @Override
    @Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
    public CustomerResponse get(long id) {
        return answer(customers.findById(id).orElseThrow(() -> unknown(id)));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public CustomerResponse create(NewCustomer body) {
        return answer(saves.create(steps, body));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public CustomerResponse update(long id, CustomerChange body) {
        return answer(saves.change(steps, id, body.version(), new ChangedCustomer(id, body.name(), body.contact(), body.version())));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<CustomerResponse> save(CustomerChanges body) {
        var saved = saves.saveTable(steps, new TableChanges<>(body.added(), body.changed()));
        var counts = counts(saved.stream().map(Customer::getId).toList());
        return saved.stream().map(customer -> mapper.toResponse(customer, counts.getOrDefault(customer.getId(), 0L))).toList();
    }

    /** One transaction for the customer and all of its companies; their connections close after it. */
    @Override
    public CustomerResponse suspend(long id) {
        var stopped = new ArrayList<String>();
        var answer = tx.execute(status -> {
            var customer = inState(id, true);
            for (Tenant tenant : tenants.findByCustomerIdAndStateOrderByCode(id, TenantState.ACTIVE)) {
                var was = AuditTrail.State.of(tenant);
                tenant.suspend();
                audit.add(AuditAction.SUSPEND, tenant.getCode(), was, AuditTrail.State.of(tenant));
                stopped.add(tenant.getCode());
            }
            return answer(saves.change(states, id, customer.getVersion(), CustomerState.SUSPENDED));
        });
        serving.stopServing(stopped);
        return answer;
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public CustomerResponse activate(long id) {
        var customer = inState(id, false);
        return answer(saves.change(states, id, customer.getVersion(), CustomerState.ACTIVE));
    }

    /** Waits for a company of this customer that is just being activated or added. */
    private Customer inState(long id, boolean active) {
        var customer = customers.findForUpdate(id).orElseThrow(() -> unknown(id));
        if (customer.isActive() != active) {
            throw Problem.of(CatalogError.CUSTOMER_STATE, "the customer is " + customer.getState() + " already");
        }
        return customer;
    }

    private CustomerResponse answer(Customer customer) {
        return mapper.toResponse(customer, counts(List.of(customer.getId())).getOrDefault(customer.getId(), 0L));
    }

    private Map<Long, Long> counts(Collection<Long> ids) {
        return tenants.countByCustomer(ids).stream().collect(Collectors.toMap(TenantCount::customerId, TenantCount::tenants));
    }

    private static Problem unknown(long id) {
        return Problem.notFound("customer", id);
    }
}
