package dev.cargopilot.platform.dto;

import jakarta.validation.constraints.NotBlank;

public record RefreshRequest(@NotBlank String tenant, @NotBlank String refreshToken) {}
