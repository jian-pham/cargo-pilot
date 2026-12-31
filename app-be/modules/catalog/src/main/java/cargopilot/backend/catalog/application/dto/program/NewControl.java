package cargopilot.backend.catalog.application.dto.program;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Map;

/** A button of a program that the system administrator adds. {@code code} is the permission, such as invoice:write. */
public record NewControl(
        @NotBlank @Size(max = 60) @Pattern(regexp = "[a-z][a-z-]*:[a-z][a-z-]*") String code,
        @NotBlank @Size(max = 100) String name,
        Map<String, String> names) {}
