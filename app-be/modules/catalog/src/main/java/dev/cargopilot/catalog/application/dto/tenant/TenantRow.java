package dev.cargopilot.catalog.application.dto.tenant;

import dev.cargopilot.catalog.domain.model.TenantState;
import java.time.LocalDate;

/** @param packageName null, like {@code endsOn}, when no subscription is in force today */
public record TenantRow(String code, String name, String customerName, String country, String packageName, LocalDate endsOn, TenantState state) {}
