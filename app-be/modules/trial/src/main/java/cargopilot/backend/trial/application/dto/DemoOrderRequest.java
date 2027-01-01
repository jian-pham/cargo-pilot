package cargopilot.backend.trial.application.dto;

import cargopilot.backend.common.saving.lines.SentLine;
import cargopilot.backend.common.saving.table.StoredRow;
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
import java.util.List;
import java.util.Map;

/**
 * What an option asks for, such as the number, is checked by its step: here is only what counts for everybody.
 *
 * @param id only in a table
 * @param tried by a new order instead of what the company chose, by the name of the option. Only this trial lets a caller choose
 */
public record DemoOrderRequest(
        Long id, @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String number, @NotBlank @Size(max = 100) String customer, @Size(max = 100) String city, @Size(max = 100) String port,
        @Size(max = 30) String taxNumber, @Size(max = 3) String currency, @Positive @Digits(integer = 9, fraction = 8) BigDecimal rate, @Size(max = 200) String note,
        @NotNull @Size(min = 1, max = 50) List<@NotNull @Valid Line> lines, Map<String, String> tried, int version) implements StoredRow {
    /** @param id null for a new one */
    public record Line(Long id, @NotBlank @Size(max = 200) String description, @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 4) BigDecimal amount,
            @NotNull @PositiveOrZero @Max(100) @Digits(integer = 3, fraction = 2) BigDecimal vatPercent) implements SentLine {}
}
