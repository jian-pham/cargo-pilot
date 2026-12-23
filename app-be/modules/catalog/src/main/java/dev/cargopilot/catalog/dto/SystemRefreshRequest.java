package dev.cargopilot.catalog.dto;

import jakarta.validation.constraints.NotBlank;

public record SystemRefreshRequest(@NotBlank String refreshToken) {}
