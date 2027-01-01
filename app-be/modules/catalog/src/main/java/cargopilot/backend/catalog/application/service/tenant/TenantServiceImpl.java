package cargopilot.backend.catalog.application.service.tenant;

import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.dto.tenant.NewTenant;
import cargopilot.backend.catalog.application.dto.tenant.TenantChange;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.dto.tenant.TenantRow;
import cargopilot.backend.catalog.application.mapper.TenantMapper;
import cargopilot.backend.catalog.application.port.in.TenantService;
import cargopilot.backend.catalog.application.port.out.ConnectionCheck;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.application.service.subscription.SubscriptionsToday;
import cargopilot.backend.catalog.application.service.tenant.save.TenantRegistration;
import cargopilot.backend.catalog.application.service.tenant.save.TenantServing;
import cargopilot.backend.catalog.application.service.tenant.util.ConnectionTestFacts;
import cargopilot.backend.catalog.application.service.tenant.util.TenantAnswers;
import cargopilot.backend.catalog.application.service.tenant.util.TenantFacts;
import cargopilot.backend.catalog.application.service.tenant.util.TenantRefusals;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import java.util.Collection;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.validation.annotation.Validated;

/** {@link TenantRegistration} adds a company, and {@link TenantServing} opens and closes its database. */
@Service
@Validated
class TenantServiceImpl implements TenantService {
    private static final Sort BY_CODE = Sort.by("code");
    private static final String TEST_WORKED = "OK";

    private final TenantStore tenants;
    private final ConnectionCheck check;
    private final TenantRegistration registration;
    private final TenantServing serving;
    private final SubscriptionsToday today;
    private final TenantAnswers answers;
    private final AuditTrail audit;
    private final TenantMapper mapper;
    private final CatalogReload reload;
    private final TransactionTemplate tx;

    TenantServiceImpl(TenantStore tenants, ConnectionCheck check, TenantRegistration registration, TenantServing serving, SubscriptionsToday today,
            TenantAnswers answers, AuditTrail audit, TenantMapper mapper, CatalogReload reload, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.tenants = tenants;
        this.check = check;
        this.registration = registration;
        this.serving = serving;
        this.today = today;
        this.answers = answers;
        this.audit = audit;
        this.mapper = mapper;
        this.reload = reload;
        this.tx = CatalogDatabase.alwaysItsOwn(transactions);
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
        return registration.register(request);
    }

    @Override
    public TenantResponse change(String code, TenantChange request) {
        return tx.execute(status -> {
            var database = answers.existing(code);
            var tenant = database.getTenant();
            Problem.checkVersion(request.version(), tenant.getVersion());
            var before = TenantFacts.of(tenant);
            tenant.change(TextCleaner.clean(request.name()), request.language());
            reload.loadAfterCommit();
            audit.add(AuditAction.CHANGE_TENANT, code, before, TenantFacts.of(tenant));
            return answers.of(database);
        });
    }

    @Override
    public void testConnection(DatabaseConnection connection) {
        var failure = check.failureOf(connection);
        // Also when it worked: a test is a look into the network.
        tx.executeWithoutResult(status -> audit.add(AuditAction.TEST_CONNECTION, null, null,
                ConnectionTestFacts.of(connection, failure.map(Enum::name).orElse(TEST_WORKED))));
        failure.ifPresent(reason -> {
            throw TenantRefusals.notConnected(reason);
        });
    }

    @Override
    public TenantResponse activate(String code) {
        return serving.activate(code);
    }

    @Override
    public TenantResponse suspend(String code) {
        return serving.suspend(code);
    }

    @Override
    public TenantResponse changeConnection(String code, DatabaseConnection connection) {
        return serving.changeConnection(code, connection);
    }

    @Override
    public void stopServing(Collection<String> codes) {
        serving.stop(codes);
    }
}
