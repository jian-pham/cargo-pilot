package cargopilot.backend.trial.domain.model;

import cargopilot.backend.common.history.RecordCode;
import cargopilot.backend.common.logic.KeepsChoices;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A bill of lading to try options on a large screen. It is no design of a shipment: what the product is built around is not decided. */
@Entity
@Table(schema = "trial")
public class DemoBl extends BaseEntity implements KeepsChoices {
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(updatable = false)
    private Map<String, String> choices;

    @RecordCode
    private String number;
    private String masterNumber;
    private String bookingNumber;
    private String customer;
    private String shipper;
    private String consignee;
    private String notifyParty;
    private String agent;
    private String carrier;
    private String vessel;
    private String voyage;
    private String receipt;
    private String loading;
    private String discharge;
    private String delivery;
    private LocalDate departure;
    private LocalDate arrival;
    private Integer packages;
    private BigDecimal weightKg;
    private BigDecimal volumeCbm;
    private String commodity;
    @Enumerated(EnumType.STRING)
    private DemoBlTerm term;
    @Enumerated(EnumType.STRING)
    private DemoBlKind kind;
    private String salesPerson;
    private String issuedAt;
    private LocalDate issuedOn;
    private String marks;
    private String goods;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<DemoBlContainer> containers;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<DemoBlFreight> charges;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<DemoBlFreight> agentCharges;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<DemoBlFreight> costs;

    // Worked out at each save, in the currency of the company.
    private BigDecimal receivable;
    private BigDecimal tax;
    private BigDecimal agentBalance;
    private BigDecimal payable;
    private BigDecimal profit;

    protected DemoBl() {}

    /** @param choices that somebody tries. RecordGate adds those of the company */
    public DemoBl(Map<String, String> choices) {
        this.choices = Map.copyOf(choices);
    }

    public List<DemoBlFreight> freight(DemoBlTable table) {
        return switch (table) {
            case CHARGES -> charges;
            case AGENT_CHARGES -> agentCharges;
            case COSTS -> costs;
        };
    }

    /** Puts another line in the place of each one, in all three tables. */
    public void changeFreight(UnaryOperator<DemoBlFreight> change) {
        charges = charges.stream().map(change).toList();
        agentCharges = agentCharges.stream().map(change).toList();
        costs = costs.stream().map(change).toList();
    }

    /** A side is only in Debit/Credit, and a tax only on what the customer is charged. */
    public void tidyFreight() {
        charges = charges.stream().map(line -> line.in(DemoBlTable.CHARGES)).toList();
        agentCharges = agentCharges.stream().map(line -> line.in(DemoBlTable.AGENT_CHARGES)).toList();
        costs = costs.stream().map(line -> line.in(DemoBlTable.COSTS)).toList();
    }

    /** False while a line has no amount, because its currency or exchange rate is missing or wrong. */
    public boolean canAddUp() {
        return Stream.of(charges, agentCharges, costs).flatMap(List::stream).allMatch(line -> line.localAmount() != null);
    }

    /** What the customer is charged, what the agent owes and what is owed, all before tax. Tax is no profit. Only for one that {@link #canAddUp}. */
    public void addUp(BigDecimal tax) {
        this.tax = tax;
        receivable = Amounts.sum(charges, DemoBlFreight::localAmount);
        agentBalance = Amounts.sum(agentCharges, DemoBlFreight::balance);
        payable = Amounts.sum(costs, DemoBlFreight::localAmount);
        profit = receivable.add(agentBalance).subtract(payable);
    }

    @Override
    public Map<String, String> getChoices() {
        return choices;
    }

    @Override
    public void keepChoices(Map<String, String> choices) {
        this.choices = Map.copyOf(choices);
    }

    /** RecordGate adds none of these, so a bill of lading has one only from whoever tried it. */
    @Override
    public boolean isTried(LogicOption<?> option) {
        return !option.isKept() && choices.containsKey(option.name());
    }

    public String getNumber() {
        return number;
    }

    public void setNumber(String number) {
        this.number = number;
    }

    public String getMasterNumber() {
        return masterNumber;
    }

    public void setMasterNumber(String masterNumber) {
        this.masterNumber = masterNumber;
    }

    public String getBookingNumber() {
        return bookingNumber;
    }

    public void setBookingNumber(String bookingNumber) {
        this.bookingNumber = bookingNumber;
    }

    public String getCustomer() {
        return customer;
    }

    public void setCustomer(String customer) {
        this.customer = customer;
    }

    public String getShipper() {
        return shipper;
    }

    public void setShipper(String shipper) {
        this.shipper = shipper;
    }

    public String getConsignee() {
        return consignee;
    }

    public void setConsignee(String consignee) {
        this.consignee = consignee;
    }

    public String getNotifyParty() {
        return notifyParty;
    }

    public void setNotifyParty(String notifyParty) {
        this.notifyParty = notifyParty;
    }

    public String getAgent() {
        return agent;
    }

    public void setAgent(String agent) {
        this.agent = agent;
    }

    public String getCarrier() {
        return carrier;
    }

    public void setCarrier(String carrier) {
        this.carrier = carrier;
    }

    public String getVessel() {
        return vessel;
    }

    public void setVessel(String vessel) {
        this.vessel = vessel;
    }

    public String getVoyage() {
        return voyage;
    }

    public void setVoyage(String voyage) {
        this.voyage = voyage;
    }

    public String getReceipt() {
        return receipt;
    }

    public void setReceipt(String receipt) {
        this.receipt = receipt;
    }

    public String getLoading() {
        return loading;
    }

    public void setLoading(String loading) {
        this.loading = loading;
    }

    public String getDischarge() {
        return discharge;
    }

    public void setDischarge(String discharge) {
        this.discharge = discharge;
    }

    public String getDelivery() {
        return delivery;
    }

    public void setDelivery(String delivery) {
        this.delivery = delivery;
    }

    public LocalDate getDeparture() {
        return departure;
    }

    public void setDeparture(LocalDate departure) {
        this.departure = departure;
    }

    public LocalDate getArrival() {
        return arrival;
    }

    public void setArrival(LocalDate arrival) {
        this.arrival = arrival;
    }

    public Integer getPackages() {
        return packages;
    }

    public void setPackages(Integer packages) {
        this.packages = packages;
    }

    public BigDecimal getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(BigDecimal weightKg) {
        this.weightKg = Amounts.plain(weightKg);
    }

    public BigDecimal getVolumeCbm() {
        return volumeCbm;
    }

    public void setVolumeCbm(BigDecimal volumeCbm) {
        this.volumeCbm = Amounts.plain(volumeCbm);
    }

    public String getCommodity() {
        return commodity;
    }

    public void setCommodity(String commodity) {
        this.commodity = commodity;
    }

    public DemoBlTerm getTerm() {
        return term;
    }

    public void setTerm(DemoBlTerm term) {
        this.term = term;
    }

    public DemoBlKind getKind() {
        return kind;
    }

    public void setKind(DemoBlKind kind) {
        this.kind = kind;
    }

    public String getSalesPerson() {
        return salesPerson;
    }

    public void setSalesPerson(String salesPerson) {
        this.salesPerson = salesPerson;
    }

    public String getIssuedAt() {
        return issuedAt;
    }

    public void setIssuedAt(String issuedAt) {
        this.issuedAt = issuedAt;
    }

    public LocalDate getIssuedOn() {
        return issuedOn;
    }

    public void setIssuedOn(LocalDate issuedOn) {
        this.issuedOn = issuedOn;
    }

    public String getMarks() {
        return marks;
    }

    public void setMarks(String marks) {
        this.marks = marks;
    }

    public String getGoods() {
        return goods;
    }

    public void setGoods(String goods) {
        this.goods = goods;
    }

    public List<DemoBlContainer> getContainers() {
        return containers;
    }

    public void setContainers(List<DemoBlContainer> containers) {
        this.containers = containers;
    }

    public List<DemoBlFreight> getCharges() {
        return charges;
    }

    public void setCharges(List<DemoBlFreight> charges) {
        this.charges = charges;
    }

    public List<DemoBlFreight> getAgentCharges() {
        return agentCharges;
    }

    public void setAgentCharges(List<DemoBlFreight> agentCharges) {
        this.agentCharges = agentCharges;
    }

    public List<DemoBlFreight> getCosts() {
        return costs;
    }

    public void setCosts(List<DemoBlFreight> costs) {
        this.costs = costs;
    }

    public BigDecimal getReceivable() {
        return receivable;
    }

    public BigDecimal getTax() {
        return tax;
    }

    public BigDecimal getAgentBalance() {
        return agentBalance;
    }

    public BigDecimal getPayable() {
        return payable;
    }

    public BigDecimal getProfit() {
        return profit;
    }
}
