package dev.cargopilot.catalog.config;

import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.Subscription;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.repository.SubscriptionRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.common.tenancy.PackageUse;
import dev.cargopilot.common.tenancy.TenantPackages;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The names and subscriptions of all companies, in memory, so that a request costs no catalog query. Read again whenever
 * one changes, before the answer to that change is sent. Only this process learns of it: ADR 0009, "As built".
 */
@Component
public class CatalogCopy implements TenantPackages {
    private static final Logger log = LoggerFactory.getLogger(CatalogCopy.class);
    private static final int READ_ONLY_DAYS = 14;
    private static final Subscribed NO_SUBSCRIPTION = new Subscribed(PackageUse.NOT_IN_PACKAGE, 0);

    record Period(LocalDate startsOn, LocalDate endsOn, Set<String> programs, int maxUsers) {
        static Period of(Subscription s) {
            return new Period(s.getStartsOn(), s.getEndsOn(), s.getSubscribed().getPrograms().stream().map(Program::getCode).collect(Collectors.toUnmodifiableSet()),
                    s.getSubscribed().getMaxUsers());
        }

        private boolean isOver(LocalDate day) {
            return endsOn != null && endsOn.isBefore(day);
        }
    }

    record Company(String name, ZoneId zone, List<Period> periods) {
        static Company of(Tenant tenant, List<Subscription> subscriptions) {
            return new Company(tenant.getName(), ZoneId.of(tenant.getTimeZone()), subscriptions.stream().map(Period::of).toList());
        }

        /** The one that began last. Periods never overlap, so when it is over, no other is in force. */
        private Optional<Period> latest(LocalDate today) {
            return periods.stream().filter(period -> !period.startsOn().isAfter(today)).max(Comparator.comparing(Period::startsOn));
        }

        private static PackageUse useOf(Period begun, LocalDate today) {
            if (begun.isOver(today.minusDays(READ_ONLY_DAYS))) {
                return PackageUse.ENDED;
            }
            return begun.isOver(today) ? PackageUse.READ_ONLY : PackageUse.FULL;
        }

        /** @param today on the clock of the company */
        PackageUse useOf(String program, LocalDate today) {
            return latest(today).map(begun -> {
                var use = useOf(begun, today);
                return use == PackageUse.ENDED || begun.programs().contains(program) ? use : PackageUse.NOT_IN_PACKAGE;
            }).orElse(PackageUse.NOT_IN_PACKAGE);
        }

        Subscribed subscriptionOn(LocalDate today) {
            return latest(today).map(begun -> new Subscribed(useOf(begun, today), begun.maxUsers())).orElse(NO_SUBSCRIPTION);
        }
    }

    private final TenantRepository tenants;
    private final SubscriptionRepository subscriptions;
    private final TransactionTemplate tx;
    private volatile Map<String, Company> companies = Map.of();
    private volatile boolean outdated;

    CatalogCopy(TenantRepository tenants, SubscriptionRepository subscriptions, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.tenants = tenants;
        this.subscriptions = subscriptions;
        this.tx = new TransactionTemplate(transactions);
        this.tx.setReadOnly(true);
        // Its own: it also runs right after a commit, while the transaction that ended is still in place.
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Override
    public PackageUse useOf(String tenant, String program) {
        var company = tenant == null ? null : companies.get(tenant);
        return company == null ? PackageUse.NOT_IN_PACKAGE : company.useOf(program, LocalDate.now(company.zone()));
    }

    @Override
    public Subscribed subscriptionOf(String tenant) {
        var company = tenant == null ? null : companies.get(tenant);
        return company == null ? NO_SUBSCRIPTION : company.subscriptionOn(LocalDate.now(company.zone()));
    }

    /** Null for a company that nobody knows. */
    String nameOf(String tenant) {
        var company = companies.get(tenant);
        return company == null ? null : company.name();
    }

    /** Null for a company that nobody knows. */
    ZoneId zoneOf(String tenant) {
        var company = companies.get(tenant);
        return company == null ? null : company.zone();
    }

    /** One at a time: the last one to run then sees every change that was stored. */
    synchronized void load() {
        companies = tx.execute(status -> {
            var byTenant = subscriptions.findAllWithPrograms().stream().collect(Collectors.groupingBy(s -> s.getTenant().getId()));
            return tenants.findAll().stream()
                    .collect(Collectors.toUnmodifiableMap(Tenant::getCode, t -> Company.of(t, byTenant.getOrDefault(t.getId(), List.of()))));
        });
        outdated = false;
    }

    /** Called inside the transaction that changes a name, a package or a subscription. */
    public void loadAfterCommit() {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                // The change is stored, so its caller must not be told that it failed.
                tryLoad();
            }
        });
    }

    @Scheduled(fixedDelayString = "${cargopilot.catalog.pools.retry-delay}")
    void loadWhenOutdated() {
        if (outdated) {
            tryLoad();
        }
    }

    private void tryLoad() {
        try {
            load();
        } catch (RuntimeException e) {
            outdated = true;
            log.error("The catalog could not be read again after a change. Until the next try the old ones apply", e);
        }
    }
}
