package dev.cargopilot.catalog.application.dto.tenant;

import dev.cargopilot.catalog.application.dto.subscription.SubscriptionResponse;
import dev.cargopilot.catalog.domain.model.TenantState;
import java.util.List;

/**
 * @param stateReason why the last activation failed, in the language of the caller, or null
 * @param subscriptions the newest first
 */
public record TenantResponse(String code, String name, String customerCode, String customerName, String country, String currency, String timeZone,
        String language, TenantState state, String stateReason, ConnectionResponse connection, List<SubscriptionResponse> subscriptions, int version) {}
