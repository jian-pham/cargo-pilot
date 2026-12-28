package dev.cargopilot.catalog.application.dto.customer;

/** How many companies one customer has. */
public record TenantCount(Long customerId, long tenants) {}
