package cargopilot.backend.trial.domain.model;

import cargopilot.backend.common.history.RecordCode;
import cargopilot.backend.common.logic.KeepsChoices;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.paging.PageLimits;
import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** An order to try the flexible options on (ADR 0038). It is no design of anything in the product. */
@Entity
@Table(schema = "trial")
public class DemoOrder extends BaseEntity implements KeepsChoices {
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(updatable = false)
    private Map<String, String> choices;

    @Enumerated(EnumType.STRING)
    private DemoState state = DemoState.DRAFT;
    /** Null until it is issued. */
    private String invoiceNumber;

    @RecordCode
    private String number;
    private String customer;
    private String city;
    private String port;
    private String taxNumber;
    private String currency;
    /** From the currency of the order to that of the company. */
    private BigDecimal rate;
    private String note;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("place")
    @BatchSize(size = PageLimits.MAX_SIZE)
    private List<DemoOrderLine> lines = new ArrayList<>();

    // Worked out at each save.
    private BigDecimal net;
    private BigDecimal tax;
    private BigDecimal withheld;
    private BigDecimal total;
    private BigDecimal localTotal;

    protected DemoOrder() {}

    /** @param choices that somebody tries. RecordGate adds those of the company */
    public DemoOrder(Map<String, String> choices) {
        this.choices = Map.copyOf(choices);
    }

    /** False while the currency or the rate is missing or wrong: then nothing can be worked out. */
    public boolean canAddUp() {
        return Amounts.isCurrency(currency) && rate != null;
    }

    /** Works out every sum. Only for an order that {@link #canAddUp}. */
    public void addUp(BigDecimal tax, BigDecimal withheld, String localCurrency) {
        this.tax = tax;
        this.withheld = withheld;
        net = Amounts.sum(lines, DemoOrderLine::getAmount);
        total = net.add(tax).subtract(withheld);
        localTotal = Amounts.round(total.multiply(rate), localCurrency);
    }

    @Override
    public Map<String, String> getChoices() {
        return choices;
    }

    @Override
    public void keepChoices(Map<String, String> choices) {
        this.choices = Map.copyOf(choices);
    }

    /** RecordGate adds none of these, so an order has one only from whoever tried it: then the limit can be tried, and deleting the order later. */
    @Override
    public boolean isTried(LogicOption<?> option) {
        return !option.isKept() && choices.containsKey(option.name());
    }

    public DemoState getState() {
        return state;
    }

    public void setState(DemoState state) {
        this.state = state;
    }

    public String getInvoiceNumber() {
        return invoiceNumber;
    }

    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }

    public String getNumber() {
        return number;
    }

    public void setNumber(String number) {
        this.number = number;
    }

    public String getCustomer() {
        return customer;
    }

    public void setCustomer(String customer) {
        this.customer = customer;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getPort() {
        return port;
    }

    public void setPort(String port) {
        this.port = port;
    }

    public String getTaxNumber() {
        return taxNumber;
    }

    public void setTaxNumber(String taxNumber) {
        this.taxNumber = taxNumber;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public BigDecimal getRate() {
        return rate;
    }

    public void setRate(BigDecimal rate) {
        this.rate = Amounts.plain(rate);
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    /** The list itself: {@link cargopilot.backend.common.saving.lines.RecordLines} brings it to what was sent, and it is never replaced. */
    public List<DemoOrderLine> getLines() {
        return lines;
    }

    public BigDecimal getNet() {
        return net;
    }

    public BigDecimal getTax() {
        return tax;
    }

    public BigDecimal getWithheld() {
        return withheld;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public BigDecimal getLocalTotal() {
        return localTotal;
    }
}
