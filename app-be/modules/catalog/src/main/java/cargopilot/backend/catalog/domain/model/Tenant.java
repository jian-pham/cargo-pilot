package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One company of a customer. */
@Entity
@Table(schema = "catalog")
public class Tenant extends BaseEntity {
    /** Never changes: users type it to sign in, and tokens and events carry it. */
    @Column(updatable = false)
    private String code;

    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Customer customer;

    private String country;
    private String currency;
    private String timeZone;
    private String language;

    @Enumerated(EnumType.STRING)
    private TenantState state = TenantState.PREPARING;

    @Enumerated(EnumType.STRING)
    private ConnectionFailure stateReason;

    /** What was chosen of the logic options, by name (ADR 0036). */
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> logic = Map.of();

    /** In which order the options of a record run, by the name of the record (ADR 0041). One that is not in it has the order of the product. */
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, List<String>> stepOrders = Map.of();

    protected Tenant() {}

    public Tenant(String code, String name, Customer customer, String country, String currency, String timeZone, String language) {
        this.code = code;
        this.name = name;
        this.customer = customer;
        this.country = country;
        this.currency = currency;
        this.timeZone = timeZone;
        this.language = language;
    }

    public void change(String name, String language) {
        this.name = name;
        this.language = language;
    }

    public Map<String, String> getLogic() {
        return logic;
    }

    public void setLogic(Map<String, String> logic) {
        this.logic = Map.copyOf(logic);
    }

    public Map<String, List<String>> getStepOrders() {
        return stepOrders;
    }

    public void setStepOrders(Map<String, List<String>> stepOrders) {
        this.stepOrders = Map.copyOf(stepOrders);
    }

    /** The date on the company's own clock. Its subscriptions start and end by it. */
    public LocalDate today() {
        return LocalDate.now(ZoneId.of(timeZone));
    }

    public void activate() {
        state = TenantState.ACTIVE;
        stateReason = null;
    }

    /** The state stays as it was: a company that cannot be opened is not served. */
    public void activationFailed(ConnectionFailure reason) {
        stateReason = reason;
    }

    public void suspend() {
        state = TenantState.SUSPENDED;
        stateReason = null;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public Customer getCustomer() {
        return customer;
    }

    public String getCountry() {
        return country;
    }

    public String getCurrency() {
        return currency;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public String getLanguage() {
        return language;
    }

    public TenantState getState() {
        return state;
    }

    public ConnectionFailure getStateReason() {
        return stateReason;
    }
}
