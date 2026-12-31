package cargopilot.backend.catalog.application.dto.administrator;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SystemLoginRequest(@NotBlank String loginId, @NotBlank @Size(max = 72) String password) {}
