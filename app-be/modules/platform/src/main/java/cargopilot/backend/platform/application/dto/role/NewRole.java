package cargopilot.backend.platform.application.dto.role;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

/**
 * The code can never be changed later.
 *
 * @param controls codes of controls, such as those of the role it is a copy of. Absent for a role that may do nothing yet
 */
public record NewRole(
        @NotBlank @Size(max = 30) @Pattern(regexp = "[A-Z0-9][A-Z0-9_-]*") String code,
        @NotBlank @Size(max = 100) String name,
        Set<@NotNull String> controls) {
    public NewRole {
        controls = controls == null ? Set.of() : controls;
    }
}
