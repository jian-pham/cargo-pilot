package cargopilot.backend.trial.domain.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * One line of the freight of a bill of lading, in any of its three tables. Stored inside the bill.
 *
 * @param party who pays or is paid, as plain text
 * @param side only in Debit/Credit
 * @param currency of the rate. Null in a line from before, which means that of the company
 * @param exchangeRate from that currency to the one of the company
 * @param vatPercent only of what the customer is charged
 * @param amount in the currency of the rate
 * @param localAmount the same in the currency of the company
 */
public record DemoBlFreight(DemoBlChargeCode code, String name, String party, DemoBlSide side, DemoBlUnit unit, String containerType, DemoBlTerm term, String currency, BigDecimal rate,
        BigDecimal quantity, BigDecimal exchangeRate, LocalDate exchangeDay, BigDecimal vatPercent, BigDecimal amount, BigDecimal localAmount) {
    /** Otherwise 10 typed as 10.00 would be a change, with a line in the history. */
    public DemoBlFreight {
        rate = Amounts.plain(rate);
        quantity = Amounts.plain(quantity);
        exchangeRate = Amounts.plain(exchangeRate);
        vatPercent = Amounts.plain(vatPercent);
        amount = Amounts.plain(amount);
        localAmount = Amounts.plain(localAmount);
    }

    /** Without what this table does not have. */
    DemoBlFreight in(DemoBlTable table) {
        var ownSide = table != DemoBlTable.AGENT_CHARGES ? null : side == null ? DemoBlSide.DEBIT : side;
        return new DemoBlFreight(code, name, party, ownSide, unit, containerType, term, currency, rate, quantity, exchangeRate, exchangeDay, table == DemoBlTable.CHARGES ? vatPercent : null, amount, localAmount);
    }

    public DemoBlFreight in(String currency, BigDecimal exchangeRate, LocalDate exchangeDay) {
        return new DemoBlFreight(code, name, party, side, unit, containerType, term, currency, rate, quantity, exchangeRate, exchangeDay, vatPercent, amount, localAmount);
    }

    /** With what the save worked out. */
    public DemoBlFreight with(BigDecimal amount, BigDecimal localAmount) {
        return new DemoBlFreight(code, name, party, side, unit, containerType, term, currency, rate, quantity, exchangeRate, exchangeDay, vatPercent, amount, localAmount);
    }

    /** What the agent owes us is more than nothing, and what we owe the agent is less. */
    BigDecimal balance() {
        return side == DemoBlSide.CREDIT ? localAmount.negate() : localAmount;
    }
}
