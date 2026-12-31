package cargopilot.backend.trial.application.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * @param currency may be empty when a rule fills it in
 * @param rate not needed in the currency of the company
 * @param vat only when VAT is by hand
 */
public record BillRequest(
        @NotBlank @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String number, @NotNull Long customerId, @NotNull LocalDate billDate, LocalDate departureDate,
        @Size(max = 3) String currency, @Positive @Digits(integer = 9, fraction = 8) BigDecimal rate, @PositiveOrZero @Digits(integer = 12, fraction = 4) BigDecimal vat,
        @NotNull @Size(min = 1, max = 50) List<@NotNull @Valid Line> lines, int version) {
    public record Line(@NotBlank @Size(max = 200) String description, @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 4) BigDecimal amount,
            @NotNull @PositiveOrZero @Max(100) @Digits(integer = 3, fraction = 2) BigDecimal vatPercent) {}
}
