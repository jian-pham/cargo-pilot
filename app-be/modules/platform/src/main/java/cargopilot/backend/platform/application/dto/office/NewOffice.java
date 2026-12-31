package cargopilot.backend.platform.application.dto.office;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * The code can never be changed later.
 *
 * @param timeZone a name such as America/Toronto, never an offset
 */
public record NewOffice(
        @NotBlank @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String code,
        @NotBlank @Size(max = 100) String name,
        @NotBlank String timeZone) {}
