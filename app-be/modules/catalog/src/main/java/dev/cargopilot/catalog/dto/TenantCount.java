package dev.cargopilot.catalog.dto;

/** How many companies one customer has. */
public record TenantCount(Long customerId, long tenants) {}
