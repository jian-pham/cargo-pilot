package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.NewSubscription;
import dev.cargopilot.catalog.dto.TenantResponse;

/** Which package a company has, and when. */
public interface SubscriptionService {
    /**
     * Gives a company a package from a day on. An open-ended one that began earlier is closed the day before. Any other
     * meeting of two periods is refused.
     */
    TenantResponse add(String tenant, NewSubscription body);
}
