package cargopilot.backend.catalog.application.service.tenant.save;

import cargopilot.backend.catalog.application.dto.tenant.NewTenant;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.port.out.CustomerStore;
import cargopilot.backend.catalog.application.port.out.PasswordCipher;
import cargopilot.backend.catalog.application.port.out.TenantDatabaseStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.subscription.SubscriptionPeriods;
import cargopilot.backend.catalog.application.service.tenant.util.RegistrationFacts;
import cargopilot.backend.catalog.application.service.tenant.util.TenantAnswers;
import cargopilot.backend.catalog.application.service.tenant.util.TenantRefusals;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantDatabase;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Countries;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.time.TimeZones;
import java.util.Currency;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Records a new company with its connection and its first subscription. Its database is not touched. */
@Component
public class TenantRegistration {
    /** The address of the page that adds a company ends with it, so no company can have it as its code. */
    private static final String RESERVED_CODE = "new";
    private static final Set<String> CURRENCIES =
            Currency.getAvailableCurrencies().stream().map(Currency::getCurrencyCode).collect(Collectors.toUnmodifiableSet());

    private final CustomerStore customers;
    private final TenantStore tenants;
    private final TenantDatabaseStore databases;
    private final PasswordCipher cipher;
    private final SubscriptionPeriods periods;
    private final TenantAnswers answers;
    private final AuditTrail audit;
    /** It changes no pool, so it joins the transaction that keeps the key of the call (ADR 0023). */
    private final TransactionTemplate joining;

    TenantRegistration(CustomerStore customers, TenantStore tenants, TenantDatabaseStore databases, PasswordCipher cipher, SubscriptionPeriods periods,
            TenantAnswers answers, AuditTrail audit, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.customers = customers;
        this.tenants = tenants;
        this.databases = databases;
        this.cipher = cipher;
        this.periods = periods;
        this.answers = answers;
        this.audit = audit;
        this.joining = new TransactionTemplate(transactions);
    }

    public TenantResponse register(NewTenant request) {
        requireKnown(request);
        return joining.execute(status -> store(request));
    }

    private TenantResponse store(NewTenant request) {
        var customer = customers.findForShare(request.customerCode()).orElseThrow(() -> Problem.field("customerCode", FieldError.INVALID));
        TenantRefusals.requireActive(customer);
        var tenant = tenants.save(new Tenant(request.code(), TextCleaner.clean(request.name()), customer, request.country(), request.currency(),
                request.timeZone(), request.language()));
        var database = new TenantDatabase(tenant);
        TenantServing.apply(request.connection(), cipher.encrypt(request.connection().password()), database);
        databases.save(database);
        var subscription = periods.add(tenant, request.packageCode(), request.startsOn(), request.endsOn());
        audit.add(AuditAction.REGISTER, request.code(), null, RegistrationFacts.of(tenant, subscription, database));
        return answers.of(database);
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
}
