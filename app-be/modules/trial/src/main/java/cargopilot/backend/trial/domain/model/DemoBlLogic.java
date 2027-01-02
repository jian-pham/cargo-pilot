package cargopilot.backend.trial.domain.model;

import cargopilot.backend.common.logic.LogicOption;
import java.math.BigDecimal;
import java.util.List;

/** Options for a large screen, made like that of a bill of lading (ADR 0038). What they do on the screen is in the frontend, in bl/opts.ts and bl/steps. */
public final class DemoBlLogic {
    private static final String SCREEN = "ACC_OPR_DBL";

    /** BlNumberStep */
    public static final LogicOption<DemoNumber> NUMBER = LogicOption.choice("bl.number", DemoNumber.TYPED, SCREEN);
    /** BlPartiesStep */
    public static final LogicOption<DemoBlParties> PARTIES = LogicOption.choice("bl.parties", DemoBlParties.TYPED, SCREEN);
    /** BlTotalsStep */
    public static final LogicOption<DemoBlTotals> TOTALS = LogicOption.choice("bl.totals", DemoBlTotals.TYPED, SCREEN);
    /** BlTaxStep */
    public static final LogicOption<DemoBlTax> TAX = LogicOption.choice("bl.tax", DemoBlTax.NONE, SCREEN).in("VN", DemoBlTax.VAT).in("MX", DemoBlTax.VAT);
    /** BlCurrenciesStep */
    public static final LogicOption<DemoCurrencies> CURRENCIES = LogicOption.choice("bl.currencies", DemoCurrencies.OWN, SCREEN);
    /** BlCustomsStep. It only refuses, so a stored one follows today (ADR 0039), as with all that are of today */
    public static final LogicOption<DemoBlCustoms> CUSTOMS = LogicOption.choice("bl.customs", DemoBlCustoms.FREE, SCREEN).asOfToday();
    /** BlDatesStep */
    public static final LogicOption<DemoBlDates> DATES = LogicOption.choice("bl.dates", DemoBlDates.FREE, SCREEN).asOfToday();
    /** BlDatesStep */
    public static final LogicOption<BigDecimal> DAYS = LogicOption.number("bl.days", "180", "1", "3650", SCREEN).asOfToday();

    /** BlKindStep */
    public static final LogicOption<DemoBlKinds> KINDS = LogicOption.choice("bl.kind", DemoBlKinds.ALL, SCREEN).asOfToday();
    /** BlPackagesStep */
    public static final LogicOption<BigDecimal> MOST_PACKAGES = LogicOption.number("bl.most-packages", "1000", "1", "9999999", SCREEN).asOfToday().shown();
    /** BlDeleteStep */
    public static final LogicOption<DemoBlDelete> DELETE = LogicOption.choice("bl.delete", DemoBlDelete.ALLOWED, SCREEN).asOfToday();
    /** BlContainersStep */
    public static final LogicOption<DemoBlContainersCharged> CONTAINERS_CHARGED = LogicOption.choice("bl.containers-charged", DemoBlContainersCharged.FREE, SCREEN).asOfToday();
    /** BlZeroLinesStep */
    public static final LogicOption<DemoBlZeroLines> ZERO_LINES = LogicOption.choice("bl.zero-lines", DemoBlZeroLines.FREE, SCREEN).asOfToday();

    public static final LogicOption<DemoBlNext> NEXT = LogicOption.choice("bl.next", DemoBlNext.STAY, SCREEN).onScreen();
    public static final LogicOption<DemoBlParts> PARTS = LogicOption.choice("bl.parts", DemoBlParts.ALL, SCREEN).onScreen();
    public static final LogicOption<DemoBlFees> FEES = LogicOption.choice("bl.fees", DemoBlFees.PORT_AND_TRUCK, SCREEN).onScreen();

    public static final List<LogicOption<?>> ALL = List.of(NUMBER, PARTIES, CUSTOMS, DATES, DAYS, TOTALS, MOST_PACKAGES, TAX, CURRENCIES, CONTAINERS_CHARGED, ZERO_LINES, FEES, KINDS, DELETE, NEXT, PARTS);

    private DemoBlLogic() {}
}
