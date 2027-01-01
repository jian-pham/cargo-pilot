package cargopilot.backend.trial.domain.model;

import java.math.BigDecimal;

/** What is owed to somebody, such as the carrier, in the currency of the company. Stored inside the bill of lading. */
public record DemoBlCost(String description, BigDecimal amount) {
    public DemoBlCost {
        amount = Amounts.plain(amount);
    }
}
