package cargopilot.backend.catalog.application.service.subscription;

import cargopilot.backend.catalog.application.port.out.SubscriptionPackageStore;
import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.model.Subscription;
import cargopilot.backend.catalog.domain.model.SubscriptionPackage;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import java.time.LocalDate;
import org.springframework.stereotype.Component;

/** Gives a company a package for a period. Used inside a transaction that is alone with the company. */
@Component
public class SubscriptionPeriods {
    private final SubscriptionStore subscriptions;
    private final SubscriptionPackageStore packages;
    private final CatalogReload reload;

    SubscriptionPeriods(SubscriptionStore subscriptions, SubscriptionPackageStore packages, CatalogReload reload) {
        this.subscriptions = subscriptions;
        this.packages = packages;
        this.reload = reload;
    }

    public Subscription add(Tenant tenant, String packageCode, LocalDate startsOn, LocalDate endsOn) {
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
        reload.loadAfterCommit();
        return subscriptions.saveAndFlush(new Subscription(tenant, wanted, startsOn, endsOn));
    }
}
