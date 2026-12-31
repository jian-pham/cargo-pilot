package cargopilot.backend.catalog.application.service.subscription;

import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.domain.model.Subscription;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** What is in force today. Each company has its own date, so the database is asked for three days and each clock decides. */
@Component
public class SubscriptionsToday {
    private final SubscriptionStore subscriptions;

    SubscriptionsToday(SubscriptionStore subscriptions) {
        this.subscriptions = subscriptions;
    }

    /** By the id of the company. One without a subscription in force is absent. */
    public Map<Long, Subscription> ofTenants(Collection<Long> tenants) {
        var utc = LocalDate.now(ZoneOffset.UTC);
        return subscriptions.findOfTenants(tenants, utc.minusDays(1), utc.plusDays(1)).stream().filter(SubscriptionsToday::isInForce)
                .collect(Collectors.toMap(s -> s.getTenant().getId(), Function.identity()));
    }

    /** How many companies have each package, by the id of the package. One that nobody has is absent. */
    Map<Long, Long> countByPackage(Collection<Long> packages) {
        var utc = LocalDate.now(ZoneOffset.UTC);
        return subscriptions.findOfPackages(packages, utc.minusDays(1), utc.plusDays(1)).stream().filter(SubscriptionsToday::isInForce)
                .collect(Collectors.groupingBy(s -> s.getSubscribed().getId(), Collectors.counting()));
    }

    private static boolean isInForce(Subscription subscription) {
        return subscription.isInForceOn(subscription.getTenant().today());
    }
}
