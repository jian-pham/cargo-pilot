package cargopilot.backend.platform.application.dto.signin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(@NotBlank String tenant, @NotBlank String loginId, @NotBlank @Size(max = 72) String password) {}
