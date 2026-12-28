package dev.cargopilot.trial.entity;

import dev.cargopilot.trial.constant.Amounts;
import java.math.BigDecimal;

/** What is charged. Stored inside the bill. */
public record BillLine(String description, BigDecimal amount, BigDecimal vatPercent) {
    /** Otherwise 100 typed as 100.00 would be a change, with a line in the history. */
    public BillLine {
        amount = Amounts.plain(amount);
        vatPercent = Amounts.plain(vatPercent);
    }
}
