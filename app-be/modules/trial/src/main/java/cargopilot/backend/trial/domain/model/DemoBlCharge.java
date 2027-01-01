package cargopilot.backend.trial.domain.model;

import java.math.BigDecimal;

/** What the customer is charged for one thing, in the currency of the company. Stored inside the bill of lading. */
public record DemoBlCharge(String description, BigDecimal amount, BigDecimal vatPercent) {
    public DemoBlCharge {
        amount = Amounts.plain(amount);
        vatPercent = Amounts.plain(vatPercent);
    }
}
