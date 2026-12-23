package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.dto.NewSubscription;
import dev.cargopilot.catalog.dto.TenantResponse;
import dev.cargopilot.catalog.repository.SubscriptionRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.catalog.service.SubscriptionService;
import dev.cargopilot.common.error.Problem;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(CatalogDatabase.TRANSACTIONS)
class SubscriptionServiceImpl implements SubscriptionService {
    private final TenantRepository tenants;
    private final SubscriptionRepository subscriptions;
    private final SubscriptionPeriods periods;
    private final TenantAnswers answers;
    private final AuditTrail audit;

    SubscriptionServiceImpl(TenantRepository tenants, SubscriptionRepository subscriptions, SubscriptionPeriods periods, TenantAnswers answers, AuditTrail audit) {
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
                .filter(subscription -> subscription.getEndsOn() == null).findFirst().map(AuditTrail.Period::of).orElse(null);
        var added = periods.add(tenant, body.packageCode(), body.startsOn(), body.endsOn());
        audit.add(AuditAction.ADD_SUBSCRIPTION, code, before, AuditTrail.Period.of(added));
        return answers.of(code);
    }
}
