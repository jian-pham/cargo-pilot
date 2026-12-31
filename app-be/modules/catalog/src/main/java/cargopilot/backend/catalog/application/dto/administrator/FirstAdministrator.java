package cargopilot.backend.catalog.application.dto.administrator;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record FirstAdministrator(
        @NotBlank @Size(max = 50) @Pattern(regexp = "[A-Za-z0-9._@-]*") String loginId,
        @NotBlank @Size(max = 100) String displayName,
        @Email @Size(max = 200) String email) {}
