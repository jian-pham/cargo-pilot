package cargopilot.backend.trial.domain.model;

import cargopilot.backend.common.logic.LogicOption;
import java.math.BigDecimal;
import java.util.List;

/** One option for each place where an option can do something (ADR 0038). What they do on the screens is in the frontend, in order/opts.ts. */
public final class DemoLogic {
    private static final String[] SCREENS = {"ACC_OPR_DFM", "ACC_OPR_DFG", "ACC_OPR_DGR"};

    /** NumberStep */
    public static final LogicOption<DemoNumber> NUMBER = LogicOption.choice("demo.number", DemoNumber.TYPED, SCREENS);
    /** PlaceStep */
    public static final LogicOption<DemoPlace> PLACE = LogicOption.choice("demo.place", DemoPlace.CITY, SCREENS);
    /** TaxStep */
    public static final LogicOption<DemoTax> TAX = LogicOption.choice("demo.tax", DemoTax.NONE, SCREENS).in("MX", DemoTax.IVA).in("VN", DemoTax.VAT);
    /** CurrencyStep */
    public static final LogicOption<DemoCurrencies> CURRENCY = LogicOption.choice("demo.currency", DemoCurrencies.OWN, SCREENS);
    /** LimitStep */
    public static final LogicOption<CreditAction> LIMIT = LogicOption.choice("demo.limit", CreditAction.OFF, SCREENS);
    /** LimitStep, in the currency of the company */
    public static final LogicOption<BigDecimal> LIMIT_AMOUNT = LogicOption.number("demo.limit-amount", "1000", "0", "999999999999", SCREENS);
    /** NotifyStep */
    public static final LogicOption<DemoSwitch> NOTIFY = LogicOption.choice("demo.notify", DemoSwitch.OFF, SCREENS);
    /** DeleteStep */
    public static final LogicOption<DemoDelete> DELETE = LogicOption.choice("demo.delete", DemoDelete.ANY, SCREENS);

    public static final LogicOption<DemoSwitch> ASK = LogicOption.choice("demo.ask", DemoSwitch.OFF, SCREENS).onScreen();
    public static final LogicOption<DemoNext> NEXT = LogicOption.choice("demo.next", DemoNext.STAY, SCREENS).onScreen();
    public static final LogicOption<DemoColumns> COLUMNS = LogicOption.choice("demo.columns", DemoColumns.ALL, SCREENS).onScreen();
    public static final LogicOption<DemoSwitch> SUMMARY = LogicOption.choice("demo.summary", DemoSwitch.ON, SCREENS).onScreen();

    public static final List<LogicOption<?>> ALL = List.of(TAX, CURRENCY, PLACE, NUMBER, LIMIT, LIMIT_AMOUNT, NOTIFY, DELETE, ASK, NEXT, COLUMNS, SUMMARY);

    private DemoLogic() {}
}
