package cargopilot.backend.catalog.application.dto.tenant;

import cargopilot.backend.catalog.domain.model.TenantState;
import java.time.LocalDate;

/** @param packageName null, like {@code endsOn}, when no subscription is in force today */
public record TenantRow(String code, String name, String customerName, String country, String packageName, LocalDate endsOn, TenantState state) {}
