package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.catalog.domain.model.Subscription;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.tenancy.PackageUse;
import cargopilot.backend.common.tenancy.port.TenantPackages.Subscribed;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * What is asked of a company on each request.
 *
 * @param logic what was chosen of the logic options
 * @param stepOrders in which order they run, by the record
 */
record Company(String name, ZoneId zone, String currency, String country, Map<String, String> logic, Map<String, List<String>> stepOrders, List<Period> periods) {
    static final Subscribed NO_SUBSCRIPTION = new Subscribed(PackageUse.NOT_IN_PACKAGE, 0);

    static Company of(Tenant tenant, List<Subscription> subscriptions) {
        return new Company(tenant.getName(), ZoneId.of(tenant.getTimeZone()), tenant.getCurrency(), tenant.getCountry(), Map.copyOf(tenant.getLogic()), Map.copyOf(tenant.getStepOrders()),
                subscriptions.stream().map(Period::of).toList());
    }

    /** The one that began last. Periods never overlap, so when it is over, no other is in force. */
    private Optional<Period> latest(LocalDate today) {
        return periods.stream().filter(period -> !period.startsOn().isAfter(today)).max(Comparator.comparing(Period::startsOn));
    }

    /** @param today on the clock of the company */
    PackageUse useOf(String program, LocalDate today) {
        return latest(today).map(begun -> {
            var use = begun.useOn(today);
            return use == PackageUse.ENDED || begun.programs().contains(program) ? use : PackageUse.NOT_IN_PACKAGE;
        }).orElse(PackageUse.NOT_IN_PACKAGE);
    }

    Subscribed subscriptionOn(LocalDate today) {
        return latest(today).map(begun -> new Subscribed(begun.useOn(today), begun.maxUsers())).orElse(NO_SUBSCRIPTION);
    }
}
