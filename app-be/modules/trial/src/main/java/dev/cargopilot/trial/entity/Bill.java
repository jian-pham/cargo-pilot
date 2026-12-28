package dev.cargopilot.trial.entity;

import dev.cargopilot.common.history.RecordCode;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.trial.constant.RateDateFrom;
import dev.cargopilot.trial.constant.VatWay;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A bill to try logic options on. It keeps the choices that it was made with. */
@Entity
@Table(schema = "trial")
public class Bill extends BaseEntity {
    @Enumerated(EnumType.STRING)
    @Column(updatable = false)
    private VatWay vatWay;

    @Enumerated(EnumType.STRING)
    @Column(updatable = false)
    private RateDateFrom rateDateFrom;

    @RecordCode
    private String number;
    private Long customerId;
    private LocalDate billDate;
    private LocalDate departureDate;
    private String currency;
    /** From the currency of the bill to that of the company. */
    private BigDecimal rate;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<BillLine> lines;

    /** Only when VAT is by hand. */
    private BigDecimal typedVat;

    // Worked out at each save.
    private LocalDate rateDate;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<VatLine> vatLines;

    private BigDecimal net;
    private BigDecimal vat;
    private BigDecimal total;
    private BigDecimal localTotal;

    protected Bill() {}

    public Bill(VatWay vatWay, RateDateFrom rateDateFrom) {
        this.vatWay = vatWay;
        this.rateDateFrom = rateDateFrom;
    }

    public VatWay getVatWay() {
        return vatWay;
    }

    public RateDateFrom getRateDateFrom() {
        return rateDateFrom;
    }

    public String getNumber() {
        return number;
    }

    public void setNumber(String number) {
        this.number = number;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public LocalDate getBillDate() {
        return billDate;
    }

    public void setBillDate(LocalDate billDate) {
        this.billDate = billDate;
    }

    public LocalDate getDepartureDate() {
        return departureDate;
    }

    public void setDepartureDate(LocalDate departureDate) {
        this.departureDate = departureDate;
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
        this.rate = rate;
    }

    public List<BillLine> getLines() {
        return lines;
    }

    public void setLines(List<BillLine> lines) {
        this.lines = lines;
    }

    public BigDecimal getTypedVat() {
        return typedVat;
    }

    public void setTypedVat(BigDecimal typedVat) {
        this.typedVat = typedVat;
    }

    public LocalDate getRateDate() {
        return rateDate;
    }

    public void setRateDate(LocalDate rateDate) {
        this.rateDate = rateDate;
    }

    public List<VatLine> getVatLines() {
        return vatLines;
    }

    public void setVatLines(List<VatLine> vatLines) {
        this.vatLines = vatLines;
    }

    public BigDecimal getNet() {
        return net;
    }

    public void setNet(BigDecimal net) {
        this.net = net;
    }

    public BigDecimal getVat() {
        return vat;
    }

    public void setVat(BigDecimal vat) {
        this.vat = vat;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }

    public BigDecimal getLocalTotal() {
        return localTotal;
    }

    public void setLocalTotal(BigDecimal localTotal) {
        this.localTotal = localTotal;
    }
}
