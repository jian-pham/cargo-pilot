package dev.cargopilot.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** A company to add. The code can never be changed later. The service checks that country, currency and time zone exist. */
public record NewTenant(
        @NotNull @Size(min = 2, max = 30) @Pattern(regexp = "[a-z][a-z0-9-]*") String code,
        @NotBlank @Size(max = 200) String name,
        @NotBlank String customerCode,
        @NotNull String country,
        @NotNull String currency,
        @NotNull String timeZone,
        @NotNull @Pattern(regexp = "en|vi") String language) {}
