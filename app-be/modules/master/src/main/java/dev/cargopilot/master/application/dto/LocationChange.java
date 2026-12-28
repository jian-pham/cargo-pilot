package dev.cargopilot.master.application.dto;

import dev.cargopilot.master.domain.model.LocationKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;

/** The code is not here, because it never changes. */
public record LocationChange(
        @NotBlank @Size(max = 100) String name,
        String country,
        @NotEmpty Set<@NotNull LocationKind> kinds,
        @NotBlank String timeZone,
        @NotNull Boolean active,
        int version) {}
