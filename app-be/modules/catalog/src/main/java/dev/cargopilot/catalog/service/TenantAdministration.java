package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.crypto.EncryptedPassword;
import dev.cargopilot.catalog.crypto.PasswordCipher;
import dev.cargopilot.catalog.dto.DatabaseConnection;
import dev.cargopilot.catalog.dto.NewTenant;
import dev.cargopilot.catalog.dto.TenantStatus;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.entity.TenantState;
import dev.cargopilot.catalog.repository.CustomerRepository;
import dev.cargopilot.catalog.repository.TenantDatabaseRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.common.web.Problem;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Adds companies and changes how they are served, without a restart. Opening a database takes long and may fail, so it
 * happens outside the transactions; the pools change only after the catalog did.
 */
@Service
public class TenantAdministration {
    private final CustomerRepository customers;
    private final TenantRepository tenants;
    private final TenantDatabaseRepository databases;
    private final PasswordCipher cipher;
    private final TenantPools pools;
    private final AuditTrail audit;
    private final TransactionTemplate tx;
    // Without this, a slow activation could put a company back that was suspended in the meantime.
    private final Map<String, ReentrantLock> locks = new ConcurrentHashMap<>();

    TenantAdministration(CustomerRepository customers, TenantRepository tenants, TenantDatabaseRepository databases, PasswordCipher cipher,
            TenantPools pools, AuditTrail audit, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.customers = customers;
        this.tenants = tenants;
        this.databases = databases;
        this.cipher = cipher;
        this.pools = pools;
        this.audit = audit;
        this.tx = new TransactionTemplate(transactions);
        // Always its own: the pools may change only when the change is really stored.
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /** Records the company and its connection. Nothing is opened, and nobody can use it, until it is activated. */
    public TenantStatus register(NewTenant request, DatabaseConnection connection) {
        return tx.execute(status -> {
            var customer = customers.findByCode(request.customerCode()).orElseThrow(() -> Problem.notFound("customer", request.customerCode()));
            var tenant = tenants.save(new Tenant(request.code(), request.name(), customer, request.country(), request.currency(),
                    request.timeZone(), request.language()));
            var database = new TenantDatabase(tenant);
            apply(connection, cipher.encrypt(connection.password()), database);
            databases.save(database);
            audit.add("REGISTER", request.code(), null, AuditTrail.Connection.of(database));
            return TenantStatus.of(tenant);
        });
    }

    /** Tests the connection and migrates the database first. When that fails the state stays, and the answer says why. */
    public TenantStatus activate(String code) {
        return alone(code, () -> {
            var connection = tx.execute(status -> {
                var database = find(code);
                requireState(database.getTenant(), TenantState.PREPARING, TenantState.SUSPENDED);
                return TenantConnection.of(database);
            });
            TenantPool pool;
            try {
                pool = pools.open(connection);
            } catch (RuntimeException e) {
                return change("ACTIVATION_FAILED", code, tenant -> tenant.activationFailed(FailureReason.of(e)));
            }
            return serve(code, pool, () -> change("ACTIVATE", code, Tenant::activate));
        });
    }

    /** From the moment this returns every request of the company is refused, also with a token that is still valid. */
    public TenantStatus suspend(String code) {
        return alone(code, () -> {
            var status = change("SUSPEND", code, tenant -> {
                requireState(tenant, TenantState.ACTIVE);
                tenant.suspend();
            });
            pools.remove(code);
            return status;
        });
    }

    /** An active company moves only when the new database works, and otherwise stays on the old one. */
    public TenantStatus changeConnection(String code, DatabaseConnection connection) {
        return alone(code, () -> {
            var password = cipher.encrypt(connection.password());
            var state = tx.execute(status -> find(code).getTenant().getState());
            if (state == TenantState.CLOSED) {
                throw Problem.rule("tenantClosed", "a closed company has no connection to change");
            }
            if (state != TenantState.ACTIVE) {
                return store(code, connection, password);
            }
            var target = new TenantDatabase(null);
            apply(connection, password, target);
            TenantPool pool;
            try {
                pool = pools.open(TenantConnection.of(code, target));
            } catch (RuntimeException e) {
                throw Problem.rule("connectionFailed", FailureReason.of(e));
            }
            return serve(code, pool, () -> store(code, connection, password));
        });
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
            audit.add("CHANGE_CONNECTION", code, before, AuditTrail.Connection.of(database));
            return TenantStatus.of(database.getTenant());
        });
    }

    private TenantStatus change(String action, String code, Consumer<Tenant> change) {
        return tx.execute(status -> {
            var tenant = find(code).getTenant();
            var before = AuditTrail.State.of(tenant);
            change.accept(tenant);
            audit.add(action, code, before, AuditTrail.State.of(tenant));
            return TenantStatus.of(tenant);
        });
    }

    private TenantDatabase find(String code) {
        return databases.findByTenantCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }

    private static void apply(DatabaseConnection connection, EncryptedPassword password, TenantDatabase database) {
        database.connectTo(connection.host(), connection.port(), connection.databaseName(), connection.poolSize());
        database.signInAs(connection.username(), password);
    }

    private static void requireState(Tenant tenant, TenantState... allowed) {
        if (!List.of(allowed).contains(tenant.getState())) {
            throw Problem.rule("tenantState", "not possible while the company is " + tenant.getState());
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
