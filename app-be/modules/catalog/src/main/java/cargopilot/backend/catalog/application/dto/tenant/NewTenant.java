package cargopilot.backend.catalog.application.dto.tenant;

import cargopilot.backend.common.i18n.SupportedLanguage;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * A company to add, with its database and its first package. The code can never be changed later. The service checks
 * that customer, country, currency, time zone and package exist.
 */
public record NewTenant(
        @NotNull @Size(min = 2, max = 30) @Pattern(regexp = "[a-z][a-z0-9-]*") String code,
        @NotBlank @Size(max = 200) String name,
        @NotBlank String customerCode,
        @NotNull String country,
        @NotNull String currency,
        @NotNull String timeZone,
        @NotNull @SupportedLanguage String language,
        @NotNull @Valid DatabaseConnection connection,
        @NotBlank String packageCode,
        @NotNull LocalDate startsOn,
        LocalDate endsOn) {}
