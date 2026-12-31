package cargopilot.backend.trial.domain.model;

import cargopilot.backend.common.logic.LogicOption;
import java.math.BigDecimal;

/** The decisions about bills that companies make differently (ADR 0036). Each is read by one class only. */
public final class BillLogic {
    private static final String BILLS = "ACC_OPR_TRL";

    /** VatCalculation */
    public static final LogicOption<VatWay> VAT = LogicOption.choice("bill.vat", VatWay.BY_HAND, BILLS);
    /** RateDate */
    public static final LogicOption<RateDateFrom> RATE_DATE = LogicOption.choice("bill.rate-date", RateDateFrom.BILL_DATE, BILLS);
    /** CreditLimit. A stored bill follows today, as with all that only allows or refuses (ADR 0039) */
    public static final LogicOption<CreditAction> CREDIT = LogicOption.choice("bill.credit", CreditAction.OFF, BILLS).asOfToday();
    /** CreditLimit, in the currency of the company */
    public static final LogicOption<BigDecimal> CREDIT_LIMIT = LogicOption.number("bill.credit-limit", "0", "0", "999999999999", BILLS).asOfToday();

    private BillLogic() {}
}
