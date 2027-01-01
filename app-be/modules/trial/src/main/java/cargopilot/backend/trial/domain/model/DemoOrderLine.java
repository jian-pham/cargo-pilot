package cargopilot.backend.trial.domain.model;

import cargopilot.backend.common.history.NotInHistory;
import cargopilot.backend.common.persistence.RecordLine;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** What an order charges. In a table of its own, to show how lines are saved (ADR 0043). */
@Entity
@Table(schema = "trial")
public class DemoOrderLine extends RecordLine {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", updatable = false)
    @NotInHistory
    private DemoOrder order;
    private String description;
    private BigDecimal amount;
    private BigDecimal vatPercent;

    protected DemoOrderLine() {}

    public DemoOrderLine(DemoOrder order) {
        this.order = order;
    }

    @Override
    public DemoOrder owner() {
        return order;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = Amounts.plain(amount);
    }

    public BigDecimal getVatPercent() {
        return vatPercent;
    }

    public void setVatPercent(BigDecimal vatPercent) {
        this.vatPercent = Amounts.plain(vatPercent);
    }
}
