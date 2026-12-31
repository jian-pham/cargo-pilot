package cargopilot.backend.catalog.application.dto.subscription;

import cargopilot.backend.catalog.domain.model.Codes;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

/** @param programs codes. The service checks that they exist */
public record NewPackage(
        @NotBlank @Size(max = Codes.MAX_LENGTH) @Pattern(regexp = Codes.PATTERN) String code,
        @NotBlank @Size(max = 100) String name,
        @Min(1) int maxUsers,
        @NotNull Set<@NotNull String> programs) {}
