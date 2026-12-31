package cargopilot.backend.catalog.application.dto.subscription;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** @param endsOn the last day, or null until further notice */
public record NewSubscription(@NotBlank String packageCode, @NotNull LocalDate startsOn, LocalDate endsOn) {}
