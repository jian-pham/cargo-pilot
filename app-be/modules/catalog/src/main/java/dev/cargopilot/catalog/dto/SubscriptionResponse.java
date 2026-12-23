package dev.cargopilot.catalog.dto;

import java.time.LocalDate;

public record SubscriptionResponse(Long id, String packageCode, String packageName, LocalDate startsOn, LocalDate endsOn) {}
