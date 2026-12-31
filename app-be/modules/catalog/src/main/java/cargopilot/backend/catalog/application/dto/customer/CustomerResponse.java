package cargopilot.backend.catalog.application.dto.customer;

import cargopilot.backend.catalog.domain.model.CustomerState;

/** @param tenants how many companies it has, in any state */
public record CustomerResponse(Long id, String code, String name, String contact, CustomerState state, long tenants, int version) {}
