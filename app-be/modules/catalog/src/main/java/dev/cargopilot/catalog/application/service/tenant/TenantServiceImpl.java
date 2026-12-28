package dev.cargopilot.catalog.application.service.tenant;

import dev.cargopilot.catalog.adapter.out.tenantdb.ConnectionCheck;
import dev.cargopilot.catalog.adapter.out.tenantdb.FailureReason;
import dev.cargopilot.catalog.adapter.out.tenantdb.TenantConnection;
import dev.cargopilot.catalog.adapter.out.tenantdb.TenantPool;
import dev.cargopilot.catalog.adapter.out.tenantdb.TenantPools;
import dev.cargopilot.catalog.application.dto.tenant.DatabaseConnection;
import dev.cargopilot.catalog.application.dto.tenant.NewTenant;
import dev.cargopilot.catalog.application.dto.tenant.TenantChange;
import dev.cargopilot.catalog.application.dto.tenant.TenantResponse;
import dev.cargopilot.catalog.application.dto.tenant.TenantRow;
import dev.cargopilot.catalog.application.mapper.TenantMapper;
import dev.cargopilot.catalog.application.port.in.PasswordCipherService;
import dev.cargopilot.catalog.application.port.in.StartingRoleService;
import dev.cargopilot.catalog.application.port.in.TenantService;
import dev.cargopilot.catalog.application.port.out.CustomerStore;
import dev.cargopilot.catalog.application.port.out.TenantDatabaseStore;
import dev.cargopilot.catalog.application.port.out.TenantStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy;
import dev.cargopilot.catalog.application.service.subscription.SubscriptionPeriods;
import dev.cargopilot.catalog.application.service.subscription.SubscriptionsToday;
import dev.cargopilot.catalog.domain.error.CatalogError;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.ConnectionFailure;
import dev.cargopilot.catalog.domain.model.Customer;
import dev.cargopilot.catalog.domain.model.EncryptedPassword;
import dev.cargopilot.catalog.domain.model.Tenant;
import dev.cargopilot.catalog.domain.model.TenantDatabase;
import dev.cargopilot.catalog.domain.model.TenantState;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Countries;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.time.TimeZones;
import dev.cargopilot.platform.api.TenantSetupService;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Currency;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Consumer;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.validation.annotation.Validated;

/**
 * Opening a database takes long and may fail, so it
 * happens outside the transactions; the pools change only after the catalog did.
 */
@Service
@Validated
class TenantServiceImpl implements TenantService {
    private static final Logger log = LoggerFactory.getLogger(TenantServiceImpl.class);
    private static final Sort BY_CODE = Sort.by("code");
    private static final String TEST_WORKED = "OK";
    /** The address of the page that adds a company ends with it, so no company can have it as its code. */
    private static final String RESERVED_CODE = "new";
    private static final Set<String> CURRENCIES =
            Currency.getAvailableCurrencies().stream().map(Currency::getCurrencyCode).collect(Collectors.toUnmodifiableSet());

    private final CustomerStore customers;
    private final TenantStore tenants;
    private final TenantDatabaseStore databases;
    private final PasswordCipherService cipher;
    private final TenantPools pools;
    private final ConnectionCheck check;
    private final SubscriptionPeriods periods;
    private final SubscriptionsToday today;
    private final TenantAnswers answers;
    private final TenantSetupService setup;
    private final StartingRoleService startingRoles;
    private final AuditTrail audit;
    private final TenantMapper mapper;
    private final CatalogCopy copy;
    private final TransactionTemplate tx;
    /** For what changes no pool. It joins the transaction that keeps the key of the call (ADR 0023). */
    private final TransactionTemplate joining;
    // Without this, a slow activation could put a company back that was suspended in the meantime.
    private final Map<String, ReentrantLock> locks = new ConcurrentHashMap<>();

    TenantServiceImpl(CustomerStore customers, TenantStore tenants, TenantDatabaseStore databases, PasswordCipherService cipher,
            TenantPools pools, TenantSetupService setup, StartingRoleService startingRoles, ConnectionCheck check, SubscriptionPeriods periods, SubscriptionsToday today, TenantAnswers answers,
            AuditTrail audit, TenantMapper mapper, CatalogCopy copy, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.customers = customers;
        this.tenants = tenants;
        this.databases = databases;
        this.cipher = cipher;
        this.pools = pools;
        this.check = check;
        this.periods = periods;
        this.today = today;
        this.answers = answers;
        this.setup = setup;
        this.startingRoles = startingRoles;
        this.audit = audit;
        this.mapper = mapper;
        this.copy = copy;
        this.joining = new TransactionTemplate(transactions);
        this.tx = new TransactionTemplate(transactions);
        // Always its own: the pools may change only when the change is really stored.
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Override
    public PageResult<TenantRow> list(PageQuery query, TenantState state, String customer) {
        return tx.execute(status -> {
            var found = tenants.search(query.like(), state, TextCleaner.clean(customer), query.toPageable(BY_CODE));
            var current = today.ofTenants(found.map(Tenant::getId).getContent());
            return PageResult.of(query, found, tenant -> mapper.toRow(tenant, current.get(tenant.getId())));
        });
    }

    @Override
    public TenantResponse get(String code) {
        return tx.execute(status -> answers.of(code));
    }

    @Override
    public TenantResponse register(NewTenant request) {
        requireKnown(request);
        return joining.execute(status -> {
            var customer = customers.findForShare(request.customerCode()).orElseThrow(() -> Problem.field("customerCode", FieldError.INVALID));
            requireActive(customer);
            var tenant = tenants.save(new Tenant(request.code(), TextCleaner.clean(request.name()), customer, request.country(), request.currency(),
                    request.timeZone(), request.language()));
            var database = new TenantDatabase(tenant);
            apply(request.connection(), cipher.encrypt(request.connection().password()), database);
            databases.save(database);
            var subscription = periods.add(tenant, request.packageCode(), request.startsOn(), request.endsOn());
            audit.add(AuditAction.REGISTER, request.code(), null, AuditTrail.Registration.of(tenant, subscription, database));
            return answers.of(database);
        });
    }

    @Override
    public TenantResponse change(String code, TenantChange request) {
        return tx.execute(status -> {
            var database = find(code);
            var tenant = database.getTenant();
            Problem.checkVersion(request.version(), tenant.getVersion());
            var before = AuditTrail.TenantFacts.of(tenant);
            tenant.change(TextCleaner.clean(request.name()), request.language());
            copy.loadAfterCommit();
            audit.add(AuditAction.CHANGE_TENANT, code, before, AuditTrail.TenantFacts.of(tenant));
            return answers.of(database);
        });
    }

    @Override
    public void testConnection(DatabaseConnection connection) {
        var failure = check.failureOf(connection);
        // Also when it worked: a test is a look into the network.
        tx.executeWithoutResult(status -> audit.add(AuditAction.TEST_CONNECTION, null, null,
                AuditTrail.Test.of(connection, failure.map(Enum::name).orElse(TEST_WORKED))));
        failure.ifPresent(reason -> {
            throw refused(reason);
        });
    }

    @Override
    public TenantResponse activate(String code) {
        return alone(code, () -> {
            var database = tx.execute(status -> {
                var found = find(code);
                requireState(found.getTenant(), TenantState.PREPARING, TenantState.SUSPENDED);
                requireActive(found.getTenant().getCustomer());
                return found;
            });
            TenantPool pool;
            try {
                pool = open(TenantConnection.of(database), database.getTenant());
            } catch (RuntimeException e) {
                var reason = reasonOf(code, e);
                return tx.execute(status -> changeState(AuditAction.ACTIVATION_FAILED, code, tenant -> tenant.activationFailed(reason)));
            }
            return serve(code, pool, () -> tx.execute(status -> {
                // Asked again, and held: the customer may have been suspended while the database was opened.
                var customer = tenants.findCustomerCode(code).flatMap(customers::findForShare).orElseThrow();
                requireActive(customer);
                return changeState(AuditAction.ACTIVATE, code, Tenant::activate);
            }));
        });
    }

    @Override
    public TenantResponse suspend(String code) {
        return alone(code, () -> {
            var answer = tx.execute(status -> changeState(AuditAction.SUSPEND, code, tenant -> {
                requireState(tenant, TenantState.ACTIVE);
                tenant.suspend();
            }));
            pools.remove(code);
            return answer;
        });
    }

    @Override
    public void stopServing(Collection<String> codes) {
        codes.forEach(code -> alone(code, () -> {
            // It may have been activated again while this waited.
            if (tx.execute(status -> find(code).getTenant().getState()) != TenantState.ACTIVE) {
                pools.remove(code);
            }
            return null;
        }));
    }

    @Override
    public TenantResponse changeConnection(String code, DatabaseConnection connection) {
        return alone(code, () -> {
            var password = cipher.encrypt(connection.password());
            var tenant = tx.execute(status -> find(code).getTenant());
            if (tenant.getState() == TenantState.CLOSED) {
                throw Problem.of(CatalogError.TENANT_STATE, "a closed company has no connection to change");
            }
            if (tenant.getState() != TenantState.ACTIVE) {
                return store(code, connection, password);
            }
            var target = new TenantDatabase(null);
            apply(connection, password, target);
            TenantPool pool;
            try {
                pool = open(TenantConnection.of(code, target), tenant);
            } catch (RuntimeException e) {
                throw refused(reasonOf(code, e));
            }
            return serve(code, pool, () -> store(code, connection, password));
        });
    }

    /**
     * The company becomes active, or moves, only after its first office and its roles are right: they are in another database than the
     * catalog. The roles of a company that was active before are its own.
     */
    private TenantPool open(TenantConnection connection, Tenant tenant) {
        return pools.open(connection, () -> {
            setup.prepareFirstOffice(ZoneId.of(tenant.getTimeZone()));
            if (tenant.getState() == TenantState.PREPARING) {
                setup.prepareRoles(startingRoles.rights());
            }
        });
    }

    private TenantResponse serve(String code, TenantPool pool, Supplier<TenantResponse> store) {
        TenantResponse answer;
        try {
            answer = store.get();
        } catch (RuntimeException e) {
            pool.close();
            throw e;
        }
        pools.replace(code, pool);
        return answer;
    }

    private TenantResponse store(String code, DatabaseConnection connection, EncryptedPassword password) {
        return tx.execute(status -> {
            var database = find(code);
            var before = AuditTrail.Connection.of(database);
            apply(connection, password, database);
            audit.add(AuditAction.CHANGE_CONNECTION, code, before, AuditTrail.Connection.of(database));
            return answers.of(database);
        });
    }

    private TenantResponse changeState(AuditAction action, String code, Consumer<Tenant> change) {
        var database = find(code);
        var tenant = database.getTenant();
        var before = AuditTrail.State.of(tenant);
        change.accept(tenant);
        audit.add(action, code, before, AuditTrail.State.of(tenant));
        return answers.of(database);
    }

    /** The words of the driver stay in the log. */
    private static ConnectionFailure reasonOf(String code, RuntimeException failure) {
        log.warn("The database of {} cannot be opened: {}", code, FailureReason.of(failure));
        return FailureReason.kindOf(failure);
    }

    private static Problem refused(ConnectionFailure reason) {
        return Problem.of(CatalogError.CONNECTION_FAILED, reason.name(), reason);
    }

    private static void requireActive(Customer customer) {
        if (!customer.isActive()) {
            throw Problem.of(CatalogError.CUSTOMER_STATE, "not possible while the customer is " + customer.getState());
        }
    }

    private TenantDatabase find(String code) {
        return databases.findByTenantCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }

    private static void apply(DatabaseConnection connection, EncryptedPassword password, TenantDatabase database) {
        database.connectTo(connection.host(), connection.port(), connection.databaseName(), connection.poolSize());
        database.signInAs(connection.username(), password);
    }

    private static void requireKnown(NewTenant request) {
        require(!RESERVED_CODE.equals(request.code()), "code");
        require(Countries.exists(request.country()), "country");
        require(CURRENCIES.contains(request.currency()), "currency");
        require(TimeZones.find(request.timeZone()).isPresent(), "timeZone");
    }

    private static void require(boolean known, String field) {
        if (!known) {
            throw Problem.field(field, FieldError.INVALID);
        }
    }

    private static void requireState(Tenant tenant, TenantState... allowed) {
        if (!List.of(allowed).contains(tenant.getState())) {
            throw Problem.of(CatalogError.TENANT_STATE, "not possible while the company is " + tenant.getState());
        }
    }

    private <T> T alone(String code, Supplier<T> work) {
        var lock = locks.computeIfAbsent(code, c -> new ReentrantLock());
        lock.lock();
        try {
            return work.get();
        } finally {
            lock.unlock();
        }
    }
}
