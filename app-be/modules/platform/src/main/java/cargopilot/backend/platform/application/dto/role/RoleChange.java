package cargopilot.backend.platform.application.dto.role;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RoleChange(@NotBlank @Size(max = 100) String name, int version) {}
