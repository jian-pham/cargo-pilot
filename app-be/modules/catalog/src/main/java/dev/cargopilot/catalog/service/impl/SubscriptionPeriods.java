package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.entity.Subscription;
import dev.cargopilot.catalog.entity.SubscriptionPackage;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.repository.SubscriptionPackageRepository;
import dev.cargopilot.catalog.repository.SubscriptionRepository;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import java.time.LocalDate;
import org.springframework.stereotype.Component;

/** Gives a company a package for a period. Used inside a transaction that is alone with the company. */
@Component
class SubscriptionPeriods {
    private final SubscriptionRepository subscriptions;
    private final SubscriptionPackageRepository packages;
    private final CatalogCopy copy;

    SubscriptionPeriods(SubscriptionRepository subscriptions, SubscriptionPackageRepository packages, CatalogCopy copy) {
        this.subscriptions = subscriptions;
        this.packages = packages;
        this.copy = copy;
    }

    Subscription add(Tenant tenant, String packageCode, LocalDate startsOn, LocalDate endsOn) {
        if (endsOn != null && endsOn.isBefore(startsOn)) {
            throw Problem.field("endsOn", FieldError.INVALID);
        }
        SubscriptionPackage wanted = packages.findByCode(packageCode).orElseThrow(() -> Problem.field("packageCode", FieldError.INVALID));
        var existing = subscriptions.findByTenantIdOrderByStartsOnDesc(tenant.getId());
        for (Subscription other : existing) {
            // One that began on the same day or later would have to end before it began.
            if (other.getEndsOn() == null && other.getStartsOn().isBefore(startsOn)) {
                other.endOn(startsOn.minusDays(1));
            }
        }
        if (existing.stream().anyMatch(other -> other.overlaps(startsOn, endsOn))) {
            throw Problem.of(CatalogError.SUBSCRIPTION_OVERLAP, "the company has a subscription on one of these days already");
        }
        // The shorter period must reach the database first: its own check of overlaps would refuse the new one.
        subscriptions.flush();
        copy.loadAfterCommit();
        return subscriptions.saveAndFlush(new Subscription(tenant, wanted, startsOn, endsOn));
    }
}
