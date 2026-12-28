package dev.cargopilot.catalog.application.dto.customer;

import dev.cargopilot.catalog.domain.model.CustomerState;

/** @param tenants how many companies it has, in any state */
public record CustomerResponse(Long id, String code, String name, String contact, CustomerState state, long tenants, int version) {}
