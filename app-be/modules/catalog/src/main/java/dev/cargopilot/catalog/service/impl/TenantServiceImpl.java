package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.entity.EncryptedPassword;
import dev.cargopilot.catalog.service.PasswordCipherService;
import dev.cargopilot.catalog.config.FailureReason;
import dev.cargopilot.catalog.config.TenantConnection;
import dev.cargopilot.catalog.config.TenantPool;
import dev.cargopilot.catalog.config.TenantPools;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.dto.DatabaseConnection;
import dev.cargopilot.catalog.dto.NewTenant;
import dev.cargopilot.catalog.dto.TenantStatus;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.mapper.TenantMapper;
import dev.cargopilot.catalog.repository.CustomerRepository;
import dev.cargopilot.catalog.repository.TenantDatabaseRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.catalog.service.TenantService;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.TenantSetupService;
import java.time.ZoneId;
import java.util.Currency;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Consumer;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Qualifier;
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
    private static final Set<String> COUNTRIES = Set.of(Locale.getISOCountries());
    private static final Set<String> CURRENCIES =
            Currency.getAvailableCurrencies().stream().map(Currency::getCurrencyCode).collect(Collectors.toUnmodifiableSet());

    private final CustomerRepository customers;
    private final TenantRepository tenants;
    private final TenantDatabaseRepository databases;
    private final PasswordCipherService cipher;
    private final TenantPools pools;
    private final TenantSetupService setup;
    private final AuditTrail audit;
    private final TenantMapper mapper;
    private final TransactionTemplate tx;
    // Without this, a slow activation could put a company back that was suspended in the meantime.
    private final Map<String, ReentrantLock> locks = new ConcurrentHashMap<>();

    TenantServiceImpl(CustomerRepository customers, TenantRepository tenants, TenantDatabaseRepository databases, PasswordCipherService cipher,
            TenantPools pools, TenantSetupService setup, AuditTrail audit, TenantMapper mapper, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.customers = customers;
        this.tenants = tenants;
        this.databases = databases;
        this.cipher = cipher;
        this.pools = pools;
        this.setup = setup;
        this.audit = audit;
        this.mapper = mapper;
        this.tx = new TransactionTemplate(transactions);
        // Always its own: the pools may change only when the change is really stored.
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Override
    public TenantStatus register(NewTenant request, DatabaseConnection connection) {
        requireKnown(request);
        return tx.execute(status -> {
            var customer = customers.findByCode(request.customerCode()).orElseThrow(() -> Problem.notFound("customer", request.customerCode()));
            var tenant = tenants.save(new Tenant(request.code(), request.name(), customer, request.country(), request.currency(),
                    request.timeZone(), request.language()));
            var database = new TenantDatabase(tenant);
            apply(connection, cipher.encrypt(connection.password()), database);
            databases.save(database);
            audit.add(AuditAction.REGISTER, request.code(), null, AuditTrail.Connection.of(database));
            return mapper.toStatus(tenant);
        });
    }

    @Override
    public TenantStatus activate(String code) {
        return alone(code, () -> {
            var database = tx.execute(status -> {
                var found = find(code);
                requireState(found.getTenant(), TenantState.PREPARING, TenantState.SUSPENDED);
                return found;
            });
            TenantPool pool;
            try {
                pool = open(TenantConnection.of(database), database.getTenant());
            } catch (RuntimeException e) {
                return change(AuditAction.ACTIVATION_FAILED, code, tenant -> tenant.activationFailed(FailureReason.of(e)));
            }
            return serve(code, pool, () -> change(AuditAction.ACTIVATE, code, Tenant::activate));
        });
    }

    @Override
    public TenantStatus suspend(String code) {
        return alone(code, () -> {
            var status = change(AuditAction.SUSPEND, code, tenant -> {
                requireState(tenant, TenantState.ACTIVE);
                tenant.suspend();
            });
            pools.remove(code);
            return status;
        });
    }

    @Override
    public TenantStatus changeConnection(String code, DatabaseConnection connection) {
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
                throw Problem.of(CatalogError.CONNECTION_FAILED, FailureReason.of(e));
            }
            return serve(code, pool, () -> store(code, connection, password));
        });
    }

    /** The company becomes active, or moves, only after its first office is right: the two are in different databases. */
    private TenantPool open(TenantConnection connection, Tenant tenant) {
        return pools.open(connection, () -> setup.prepareFirstOffice(ZoneId.of(tenant.getTimeZone())));
    }

    private TenantStatus serve(String code, TenantPool pool, Supplier<TenantStatus> store) {
        TenantStatus status;
        try {
            status = store.get();
        } catch (RuntimeException e) {
            pool.close();
            throw e;
        }
        pools.replace(code, pool);
        return status;
    }

    private TenantStatus store(String code, DatabaseConnection connection, EncryptedPassword password) {
        return tx.execute(status -> {
            var database = find(code);
            var before = AuditTrail.Connection.of(database);
            apply(connection, password, database);
            audit.add(AuditAction.CHANGE_CONNECTION, code, before, AuditTrail.Connection.of(database));
            return mapper.toStatus(database.getTenant());
        });
    }

    private TenantStatus change(AuditAction action, String code, Consumer<Tenant> change) {
        return tx.execute(status -> {
            var tenant = find(code).getTenant();
            var before = AuditTrail.State.of(tenant);
            change.accept(tenant);
            audit.add(action, code, before, AuditTrail.State.of(tenant));
            return mapper.toStatus(tenant);
        });
    }

    private TenantDatabase find(String code) {
        return databases.findByTenantCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }

    private static void apply(DatabaseConnection connection, EncryptedPassword password, TenantDatabase database) {
        database.connectTo(connection.host(), connection.port(), connection.databaseName(), connection.poolSize());
        database.signInAs(connection.username(), password);
    }

    private static void requireKnown(NewTenant request) {
        require(COUNTRIES.contains(request.country()), "country");
        require(CURRENCIES.contains(request.currency()), "currency");
        require(ZoneId.getAvailableZoneIds().contains(request.timeZone()), "timeZone");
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
