package dev.cargopilot.catalog.dto;

import dev.cargopilot.catalog.constant.TenantState;
import java.time.LocalDate;

/** @param packageName null, like {@code endsOn}, when no subscription is in force today */
public record TenantRow(String code, String name, String customerName, String country, String packageName, LocalDate endsOn, TenantState state) {}
