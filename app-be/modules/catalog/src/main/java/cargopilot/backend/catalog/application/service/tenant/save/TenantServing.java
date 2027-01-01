package cargopilot.backend.catalog.application.service.tenant.save;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.port.in.StartingRoleService;
import cargopilot.backend.catalog.application.port.out.CustomerStore;
import cargopilot.backend.catalog.application.port.out.PasswordCipher;
import cargopilot.backend.catalog.application.port.out.ServedDatabases;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.tenant.util.ConnectionFacts;
import cargopilot.backend.catalog.application.service.tenant.util.StateFacts;
import cargopilot.backend.catalog.application.service.tenant.util.TenantAnswers;
import cargopilot.backend.catalog.application.service.tenant.util.TenantRefusals;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.error.DatabaseUnusableException;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.EncryptedPassword;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantConnection;
import cargopilot.backend.catalog.domain.model.TenantDatabase;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.api.TenantSetupService;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Begins and stops serving a company, and moves it to another database. Opening a database takes long and may fail, so it
 * happens outside the transactions; the pools change only after the catalog did.
 */
@Component
public class TenantServing {
    private final CustomerStore customers;
    private final TenantStore tenants;
    private final PasswordCipher cipher;
    private final ServedDatabases served;
    private final TenantSetupService setup;
    private final StartingRoleService startingRoles;
    private final TenantAnswers answers;
    private final AuditTrail audit;
    /** Always its own: the pools may change only when the change is really stored. */
    private final TransactionTemplate tx;
    // Without this, a slow activation could put a company back that was suspended in the meantime.
    private final Map<String, ReentrantLock> locks = new ConcurrentHashMap<>();

    TenantServing(CustomerStore customers, TenantStore tenants, PasswordCipher cipher, ServedDatabases served, TenantSetupService setup,
            StartingRoleService startingRoles, TenantAnswers answers, AuditTrail audit, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.customers = customers;
        this.tenants = tenants;
        this.cipher = cipher;
        this.served = served;
        this.setup = setup;
        this.startingRoles = startingRoles;
        this.answers = answers;
        this.audit = audit;
        this.tx = CatalogDatabase.alwaysItsOwn(transactions);
    }

    public TenantResponse activate(String code) {
        return alone(code, () -> {
            var database = tx.execute(status -> activatable(code));
            ServedDatabases.Opened opened;
            try {
                opened = open(TenantConnection.of(database), database.getTenant());
            } catch (DatabaseUnusableException e) {
                return tx.execute(status -> changeState(AuditAction.ACTIVATION_FAILED, code, tenant -> tenant.activationFailed(e.reason())));
            }
            return serve(opened, () -> tx.execute(status -> {
                // Asked again, and held: the customer may have been suspended while the database was opened.
                var customer = tenants.findCustomerCode(code).flatMap(customers::findForShare).orElseThrow();
                TenantRefusals.requireActive(customer);
                return changeState(AuditAction.ACTIVATE, code, Tenant::activate);
            }));
        });
    }

    private TenantDatabase activatable(String code) {
        var found = answers.existing(code);
        TenantRefusals.requireState(found.getTenant(), TenantState.PREPARING, TenantState.SUSPENDED);
        TenantRefusals.requireActive(found.getTenant().getCustomer());
        return found;
    }

    public TenantResponse suspend(String code) {
        return alone(code, () -> {
            var answer = tx.execute(status -> changeState(AuditAction.SUSPEND, code, tenant -> {
                TenantRefusals.requireState(tenant, TenantState.ACTIVE);
                tenant.suspend();
            }));
            served.stop(code);
            return answer;
        });
    }

    public void stop(Collection<String> codes) {
        codes.forEach(code -> alone(code, () -> {
            // It may have been activated again while this waited.
            if (tx.execute(status -> answers.existing(code).getTenant().getState()) != TenantState.ACTIVE) {
                served.stop(code);
            }
            return null;
        }));
    }

    public TenantResponse changeConnection(String code, DatabaseConnection connection) {
        return alone(code, () -> {
            var password = cipher.encrypt(connection.password());
            var tenant = tx.execute(status -> answers.existing(code).getTenant());
            if (tenant.getState() == TenantState.CLOSED) {
                throw Problem.of(CatalogError.TENANT_STATE, "a closed company has no connection to change");
            }
            if (tenant.getState() != TenantState.ACTIVE) {
                return store(code, connection, password);
            }
            var target = new TenantDatabase(null);
            apply(connection, password, target);
            ServedDatabases.Opened opened;
            try {
                opened = open(TenantConnection.of(code, target), tenant);
            } catch (DatabaseUnusableException e) {
                throw TenantRefusals.notConnected(e.reason());
            }
            return serve(opened, () -> store(code, connection, password));
        });
    }

    /**
     * The company becomes active, or moves, only after its first office and its roles are right: they are in another database than the
     * catalog. The roles of a company that was active before are its own.
     */
    private ServedDatabases.Opened open(TenantConnection connection, Tenant tenant) {
        return served.open(connection, () -> {
            setup.prepareFirstOffice(ZoneId.of(tenant.getTimeZone()));
            if (tenant.getState() == TenantState.PREPARING) {
                setup.prepareRoles(startingRoles.rights());
            }
        });
    }

    private static TenantResponse serve(ServedDatabases.Opened opened, Supplier<TenantResponse> store) {
        TenantResponse answer;
        try {
            answer = store.get();
        } catch (RuntimeException e) {
            opened.close();
            throw e;
        }
        opened.serve();
        return answer;
    }

    private TenantResponse store(String code, DatabaseConnection connection, EncryptedPassword password) {
        return tx.execute(status -> {
            var database = answers.existing(code);
            var before = ConnectionFacts.of(database);
            apply(connection, password, database);
            audit.add(AuditAction.CHANGE_CONNECTION, code, before, ConnectionFacts.of(database));
            return answers.of(database);
        });
    }

    private TenantResponse changeState(AuditAction action, String code, Consumer<Tenant> change) {
        var database = answers.existing(code);
        var tenant = database.getTenant();
        var before = StateFacts.of(tenant);
        change.accept(tenant);
        audit.add(action, code, before, StateFacts.of(tenant));
        return answers.of(database);
    }

    static void apply(DatabaseConnection connection, EncryptedPassword password, TenantDatabase database) {
        database.connectTo(connection.host(), connection.port(), connection.databaseName(), connection.poolSize());
        database.signInAs(connection.username(), password);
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
