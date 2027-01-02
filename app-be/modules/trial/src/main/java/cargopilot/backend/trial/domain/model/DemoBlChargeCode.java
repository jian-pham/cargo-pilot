package cargopilot.backend.trial.domain.model;

import java.math.BigDecimal;
import java.util.EnumSet;
import java.util.Set;

/** What can be charged, because there is no master data for it. The rates are examples, in US dollars. The names are in the messages, as charge.bl.{code}. */
public enum DemoBlChargeCode {
    /** Ocean freight */
    OFR(DemoBlUnit.CONTAINER, DemoBlUnit.REVENUE_TON, "1450", "1300", "1200", "0", EnumSet.allOf(DemoBlTable.class), true, null),
    /** Terminal handling */
    THC(DemoBlUnit.CONTAINER, DemoBlUnit.REVENUE_TON, "180", "160", "150", "10", EnumSet.allOf(DemoBlTable.class), true, null),
    /** Documents */
    DOC(DemoBlUnit.BILL, DemoBlUnit.BILL, "45", "0", "25", "10", EnumSet.of(DemoBlTable.CHARGES, DemoBlTable.COSTS), true, null),
    /** Handling */
    HDL(DemoBlUnit.BILL, DemoBlUnit.BILL, "75", "50", "40", "10", EnumSet.allOf(DemoBlTable.class), true, null),
    /** Customs clearance */
    CUS(DemoBlUnit.BILL, DemoBlUnit.BILL, "95", "0", "70", "10", EnumSet.of(DemoBlTable.CHARGES, DemoBlTable.COSTS), false, null),
    /** Trucking */
    TRK(DemoBlUnit.CONTAINER, DemoBlUnit.TRUCK, "420", "0", "350", "10", EnumSet.of(DemoBlTable.CHARGES, DemoBlTable.COSTS), false, null),
    /** Port fee */
    PPF(DemoBlUnit.CONTAINER, DemoBlUnit.CBM, "40", "36", "34", "10", EnumSet.allOf(DemoBlTable.class), false, DemoBlFee.PORT),
    /** Truck fee */
    CTF(DemoBlUnit.CONTAINER, DemoBlUnit.CBM, "0", "0", "20", "10", EnumSet.of(DemoBlTable.COSTS), false, DemoBlFee.TRUCK),
    /** Anything else, as in the lines from before there were codes */
    OTH(DemoBlUnit.BILL, DemoBlUnit.BILL, "0", "0", "0", "10", EnumSet.allOf(DemoBlTable.class), false, null);

    private final DemoBlUnit containerUnit;
    private final DemoBlUnit looseUnit;
    private final BigDecimal sellRate;
    private final BigDecimal agentRate;
    private final BigDecimal buyRate;
    private final BigDecimal vatPercent;
    private final Set<DemoBlTable> tables;
    private final boolean usual;
    private final DemoBlFee fee;

    /** A rate for a table that it is not for is 0. */
    DemoBlChargeCode(DemoBlUnit containerUnit, DemoBlUnit looseUnit, String sellRate, String agentRate, String buyRate, String vatPercent, Set<DemoBlTable> tables, boolean usual, DemoBlFee fee) {
        this.containerUnit = containerUnit;
        this.looseUnit = looseUnit;
        this.sellRate = new BigDecimal(sellRate);
        this.agentRate = new BigDecimal(agentRate);
        this.buyRate = new BigDecimal(buyRate);
        this.vatPercent = new BigDecimal(vatPercent);
        this.tables = tables;
        this.usual = usual;
        this.fee = fee;
    }

    /** When the bill has containers. */
    public DemoBlUnit containerUnit() {
        return containerUnit;
    }

    /** When it has none. */
    public DemoBlUnit looseUnit() {
        return looseUnit;
    }

    public BigDecimal sellRate() {
        return sellRate;
    }

    public BigDecimal agentRate() {
        return agentRate;
    }

    public BigDecimal buyRate() {
        return buyRate;
    }

    public BigDecimal vatPercent() {
        return vatPercent;
    }

    public Set<DemoBlTable> tables() {
        return tables;
    }

    /** Whether most bills have it. */
    public boolean isUsual() {
        return usual;
    }

    /** Null when no button of its own adds it. */
    public DemoBlFee fee() {
        return fee;
    }
}
