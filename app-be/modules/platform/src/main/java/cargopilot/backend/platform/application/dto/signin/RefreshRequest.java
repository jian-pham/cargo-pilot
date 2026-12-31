package cargopilot.backend.platform.application.dto.signin;

import jakarta.validation.constraints.NotBlank;

public record RefreshRequest(@NotBlank String tenant, @NotBlank String refreshToken) {}
