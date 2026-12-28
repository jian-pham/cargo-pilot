package dev.cargopilot.platform.application.dto.signin;

import jakarta.validation.constraints.NotBlank;

public record RefreshRequest(@NotBlank String tenant, @NotBlank String refreshToken) {}
