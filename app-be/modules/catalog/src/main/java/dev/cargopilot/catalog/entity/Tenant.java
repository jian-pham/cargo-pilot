package dev.cargopilot.catalog.entity;

import dev.cargopilot.catalog.constant.ConnectionFailure;
import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.ZoneId;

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
