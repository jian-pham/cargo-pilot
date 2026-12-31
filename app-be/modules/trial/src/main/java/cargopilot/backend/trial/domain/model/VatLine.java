package cargopilot.backend.trial.domain.model;

import java.math.BigDecimal;

/** @param percent null when the line is about more than one, or was typed. @param base what it was worked out from */
public record VatLine(BigDecimal percent, BigDecimal base, BigDecimal amount) {
    public VatLine {
        percent = Amounts.plain(percent);
        base = Amounts.plain(base);
        amount = Amounts.plain(amount);
    }
}
