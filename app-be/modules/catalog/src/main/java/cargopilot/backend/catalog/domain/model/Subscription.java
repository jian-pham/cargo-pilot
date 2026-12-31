package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

/** The package a company has for a period. The database refuses two that overlap. */
@Entity
@Table(schema = "catalog")
public class Subscription extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Tenant tenant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id")
    private SubscriptionPackage subscribed;

    private LocalDate startsOn;
    private LocalDate endsOn;

    protected Subscription() {}

    /** @param endsOn the last day, or null until further notice */
    public Subscription(Tenant tenant, SubscriptionPackage subscribed, LocalDate startsOn, LocalDate endsOn) {
        this.tenant = tenant;
        this.subscribed = subscribed;
        this.startsOn = startsOn;
        this.endsOn = endsOn;
    }

    /** {@code day} is one on the clock of the company, see {@link Tenant#today()}. */
    public boolean isInForceOn(LocalDate day) {
        return !startsOn.isAfter(day) && (endsOn == null || !endsOn.isBefore(day));
    }

    public boolean overlaps(LocalDate from, LocalDate to) {
        return (to == null || !startsOn.isAfter(to)) && (endsOn == null || !endsOn.isBefore(from));
    }

    public void endOn(LocalDate lastDay) {
        endsOn = lastDay;
    }

    public Tenant getTenant() {
        return tenant;
    }

    public SubscriptionPackage getSubscribed() {
        return subscribed;
    }

    public LocalDate getStartsOn() {
        return startsOn;
    }

    public LocalDate getEndsOn() {
        return endsOn;
    }
}
