package cargopilot.backend.catalog.application.dto.administrator;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The login id can never be changed later: the log names people by it. */
public record NewAdministrator(
        @NotBlank @Size(max = 50) @Pattern(regexp = "[A-Za-z0-9._@-]*") String loginId,
        @NotBlank @Size(max = 100) String displayName) {}
