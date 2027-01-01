package cargopilot.backend.catalog.application.service.subscription;

import cargopilot.backend.catalog.application.dto.subscription.NewSubscription;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;
import cargopilot.backend.catalog.application.port.in.SubscriptionService;
import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.tenant.util.TenantAnswers;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.error.Problem;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(CatalogDatabase.TRANSACTIONS)
class SubscriptionServiceImpl implements SubscriptionService {
    private final TenantStore tenants;
    private final SubscriptionStore subscriptions;
    private final SubscriptionPeriods periods;
    private final TenantAnswers answers;
    private final AuditTrail audit;

    SubscriptionServiceImpl(TenantStore tenants, SubscriptionStore subscriptions, SubscriptionPeriods periods, TenantAnswers answers, AuditTrail audit) {
        this.tenants = tenants;
        this.subscriptions = subscriptions;
        this.periods = periods;
        this.answers = answers;
        this.audit = audit;
    }

    @Override
    public TenantResponse add(String code, NewSubscription body) {
        var tenant = tenants.findForUpdate(code).orElseThrow(() -> Problem.notFound("tenant", code));
        if (tenant.getState() == TenantState.CLOSED) {
            throw Problem.of(CatalogError.TENANT_STATE, "a closed company gets no subscription");
        }
        // The open-ended one, which the new one closes. Its end is then the day before.
        var before = subscriptions.findByTenantIdOrderByStartsOnDesc(tenant.getId()).stream()
                .filter(subscription -> subscription.getEndsOn() == null).findFirst().map(PeriodFacts::of).orElse(null);
        var added = periods.add(tenant, body.packageCode(), body.startsOn(), body.endsOn());
        audit.add(AuditAction.ADD_SUBSCRIPTION, code, before, PeriodFacts.of(added));
        return answers.of(code);
    }
}
