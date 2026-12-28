package dev.cargopilot.catalog.application.dto.administrator;

import jakarta.validation.constraints.NotBlank;

public record SystemRefreshRequest(@NotBlank String refreshToken) {}
