package cargopilot.backend.trial.application.dto;

import cargopilot.backend.trial.domain.model.DemoBlKind;
import cargopilot.backend.trial.domain.model.DemoBlTerm;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * What an option asks for, such as the consignee, is checked by its step: here is only what counts for everybody.
 *
 * @param tried by a new one instead of what the company chose, by the name of the option. Only the trials let a caller choose
 */
public record DemoBlRequest(
        @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String number, @Size(max = 20) String masterNumber, @Size(max = 20) String bookingNumber,
        @NotBlank @Size(max = 100) String customer, @Size(max = 100) String shipper, @Size(max = 100) String consignee, @Size(max = 100) String notifyParty, @Size(max = 100) String agent,
        @Size(max = 100) String carrier, @Size(max = 100) String vessel, @Size(max = 20) String voyage,
        @Size(max = 100) String receipt, @Size(max = 100) String loading, @Size(max = 100) String discharge, @Size(max = 100) String delivery, LocalDate departure, LocalDate arrival,
        @PositiveOrZero @Max(9_999_999) Integer packages, @PositiveOrZero @Digits(integer = 9, fraction = 3) BigDecimal weightKg, @PositiveOrZero @Digits(integer = 9, fraction = 3) BigDecimal volumeCbm,
        @Size(max = 100) String commodity,
        DemoBlTerm term, DemoBlKind kind, @Size(max = 100) String salesPerson, @Size(max = 100) String issuedAt, LocalDate issuedOn, @Size(max = 2000) String marks, @Size(max = 2000) String goods,
        @NotNull @Size(max = 50) List<@NotNull @Valid Container> containers, @NotNull @Size(max = 50) List<@NotNull @Valid Charge> charges,
        @NotNull @Size(max = 50) List<@NotNull @Valid Cost> costs, Map<String, String> tried, int version) {
    public record Container(@NotBlank @Size(max = 11) String number, @Size(max = 4) String type, @Size(max = 20) String seal, @NotNull @PositiveOrZero @Max(9_999_999) Integer packages,
            @NotNull @PositiveOrZero @Digits(integer = 7, fraction = 3) BigDecimal weightKg, @NotNull @PositiveOrZero @Digits(integer = 7, fraction = 3) BigDecimal volumeCbm) {}

    public record Charge(@NotBlank @Size(max = 200) String description, @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 4) BigDecimal amount,
            @NotNull @PositiveOrZero @Max(100) @Digits(integer = 3, fraction = 2) BigDecimal vatPercent) {}

    public record Cost(@NotBlank @Size(max = 200) String description, @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 4) BigDecimal amount) {}
}
