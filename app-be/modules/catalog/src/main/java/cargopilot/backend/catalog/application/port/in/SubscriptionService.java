package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.subscription.NewSubscription;
import cargopilot.backend.catalog.application.dto.tenant.TenantResponse;

/** Which package a company has, and when. */
public interface SubscriptionService {
    /**
     * Gives a company a package from a day on. An open-ended one that began earlier is closed the day before. Any other
     * meeting of two periods is refused.
     */
    TenantResponse add(String tenant, NewSubscription body);
}
