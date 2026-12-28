package dev.cargopilot.catalog.application.service.copy;

import dev.cargopilot.catalog.adapter.out.tenantdb.ProductDifference;
import dev.cargopilot.catalog.application.port.out.ProgramRulesStore;
import dev.cargopilot.catalog.application.port.out.SoldControlStore;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.StandardMenuStore;
import dev.cargopilot.catalog.application.port.out.SubscriptionStore;
import dev.cargopilot.catalog.application.port.out.TenantStore;
import dev.cargopilot.catalog.application.service.program.ButtonsOfPrograms;
import dev.cargopilot.catalog.domain.model.MenuSetting;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.ProgramControl;
import dev.cargopilot.catalog.domain.model.Subscription;
import dev.cargopilot.catalog.domain.model.Tenant;
import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.logic.port.CompanyLogic;
import dev.cargopilot.common.rules.Rule;
import dev.cargopilot.common.rules.port.RuleSource;
import dev.cargopilot.common.tenancy.PackageUse;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantPackages;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.MenuTree;
import dev.cargopilot.platform.api.MenuValues;
import dev.cargopilot.platform.api.ProductMenuService.Product;
import dev.cargopilot.platform.api.ProgramButton;
import dev.cargopilot.platform.api.ScreenButton;
import dev.cargopilot.platform.api.StandardMenu;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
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
 * The names and subscriptions of all companies, the programs that are on, and the standard menu, in memory, so that a request costs no
 * catalog query. Read again whenever one changes, before the answer to that change is sent. Only this process learns of it: ADR 0009,
 * "As built".
 */
@Component
public class CatalogCopy implements TenantPackages, StandardMenu, RuleSource, CompanyLogic {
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

    /** @param logic what was chosen of the logic options */
    record Company(String name, ZoneId zone, String currency, Map<String, String> logic, List<Period> periods) {
        static Company of(Tenant tenant, List<Subscription> subscriptions) {
            return new Company(tenant.getName(), ZoneId.of(tenant.getTimeZone()), tenant.getCurrency(), Map.copyOf(tenant.getLogic()), subscriptions.stream().map(Period::of).toList());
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

    /** @param sold only a package gives it to a company */
    record ProgramState(boolean sold, boolean active) {}

    /**
     * Everything that was read at one moment.
     *
     * @param names the main name of each program of the product, which the system administrator may have changed
     * @param aliases of every program that has one
     * @param urls of every program that has one
     * @param buttons of all programs
     * @param rules of every program that has some
     */
    private record Snapshot(Map<String, Company> companies, Map<String, ProgramState> programs, Map<String, String> names, Map<String, String> aliases, Map<String, String> urls, Release release, List<AddedProgram> added, List<ScreenButton> buttons, List<MenuValues> menu,
            Map<String, List<Rule>> rules) {}

    /** What releases brought, for the comparison with each company's database. */
    private record Release(Set<String> programs, Set<ProgramButton> buttons) {}

    private final TenantStore tenants;
    private final SubscriptionStore subscriptions;
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final StandardMenuStore settings;
    private final ButtonsOfPrograms screens;
    private final ProgramRulesStore rules;
    private final TransactionTemplate tx;
    private volatile Snapshot now = new Snapshot(Map.of(), Map.of(), Map.of(), Map.of(), Map.of(), new Release(Set.of(), Set.of()), List.of(), List.of(), List.of(), Map.of());
    /** The menu of the product, from the first company's database that was opened. Every one has the same: one release wrote them all. */
    private volatile List<MenuNode> released;
    /** The same with the programs that the system administrator added. */
    private volatile MenuTree product;
    private volatile MenuTree standard = MenuTree.of(List.of());
    private volatile ProductDifference difference;
    private volatile boolean outdated;

    CatalogCopy(TenantStore tenants, SubscriptionStore subscriptions, SoldProgramStore programs, SoldControlStore controls,
            StandardMenuStore settings, ButtonsOfPrograms screens, ProgramRulesStore rules, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.tenants = tenants;
        this.subscriptions = subscriptions;
        this.programs = programs;
        this.controls = controls;
        this.settings = settings;
        this.screens = screens;
        this.rules = rules;
        this.tx = new TransactionTemplate(transactions);
        this.tx.setReadOnly(true);
        // Its own: it also runs right after a commit, while the transaction that ended is still in place.
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Override
    public PackageUse useOf(String tenant, String program) {
        var current = now;
        var company = tenant == null ? null : current.companies().get(tenant);
        var state = current.programs().get(program);
        return company == null || state == null ? PackageUse.NOT_IN_PACKAGE : useOf(company, program, state, LocalDate.now(company.zone()));
    }

    /** Turned off comes before everything else: it is so for all companies, whatever they bought. */
    static PackageUse useOf(Company company, String program, ProgramState state, LocalDate today) {
        if (!state.active()) {
            return PackageUse.OFF;
        }
        return state.sold() ? company.useOf(program, today) : PackageUse.FULL;
    }

    @Override
    public Subscribed subscriptionOf(String tenant) {
        var company = tenant == null ? null : now.companies().get(tenant);
        return company == null ? NO_SUBSCRIPTION : company.subscriptionOn(LocalDate.now(company.zone()));
    }

    /** Null for a company that nobody knows. */
    public String nameOf(String tenant) {
        var company = now.companies().get(tenant);
        return company == null ? null : company.name();
    }

    /** Null for a company that nobody knows. */
    public ZoneId zoneOf(String tenant) {
        var company = now.companies().get(tenant);
        return company == null ? null : company.zone();
    }

    /** Null for a company that nobody knows. */
    public String currencyOf(String tenant) {
        var company = now.companies().get(tenant);
        return company == null ? null : company.currency();
    }

    @Override
    public Map<String, String> chosen(String tenant) {
        var company = now.companies().get(tenant);
        if (company == null) {
            throw new IllegalStateException("no company " + tenant);
        }
        return company.logic();
    }

    @Override
    public <T> T get(LogicOption<T> option) {
        String tenant = TenantContext.current();
        String value = chosen(tenant).get(option.name());
        return value == null ? option.initial()
                : option.read(value).orElseThrow(() -> new IllegalStateException(tenant + " has " + value + " for " + option + ", which this version does not know"));
    }

    @Override
    public MenuTree menu() {
        return standard;
    }

    @Override
    public List<AddedProgram> added() {
        return now.added();
    }

    @Override
    public Map<String, String> urls() {
        return now.urls();
    }

    @Override
    public List<ScreenButton> buttons() {
        return now.buttons();
    }

    @Override
    public List<Rule> rulesOf(String program) {
        return now.rules().getOrDefault(program, List.of());
    }

    /** The menu before the standard, with the added programs. Empty until the database of a company was opened. */
    public Optional<MenuTree> product() {
        return Optional.ofNullable(product);
    }

    /** Whether each company's database has this program, built or not. False until one was opened. */
    public boolean isOfProduct(String program) {
        return released != null && released.stream().anyMatch(node -> node.kind() == MenuKind.PROGRAM && node.code().equals(program));
    }

    /**
     * Called with what each company's database says, before that database is served.
     *
     * @throws ProductDifference when it has other programs or buttons than the catalog
     */
    public synchronized void compare(Product read) {
        try {
            ProductDifference.refuse(now.release().programs(), now.release().buttons(), read);
        } catch (ProductDifference e) {
            difference = e;
            throw e;
        }
        if (released == null) {
            released = List.copyOf(read.menu());
            merge();
        }
    }

    /**
     * At the start, after the databases were opened. When some were read and all differ, the release itself is wrong and nothing may run.
     * When only one does, only that company is not served. One that could not be opened says nothing, and is compared later.
     */
    public void mustHaveAgreed() {
        if (released == null && difference != null) {
            throw difference;
        }
    }

    private void merge() {
        if (released != null) {
            var nodes = new ArrayList<MenuNode>();
            released.forEach(node -> nodes.add(node.kind() == MenuKind.PROGRAM && now.names().containsKey(node.code()) ? node.named(now.names().get(node.code())) : node));
            // After the others: one with a code that the product reserves takes the place of that entry.
            now.added().stream().map(AddedProgram::toNode).filter(node -> released.stream().anyMatch(group -> group.kind() == MenuKind.GROUP && group.code().equals(node.parentCode())))
                    .forEach(nodes::add);
            nodes.replaceAll(node -> node.kind() == MenuKind.PROGRAM ? node.shownAs(now.aliases().get(node.code())) : node);
            product = MenuTree.of(nodes);
            standard = product.with(now.menu(), MenuLayer.STANDARD_PREFIX);
        }
    }

    /** One at a time: the last one to run then sees every change that was stored. */
    public synchronized void load() {
        now = tx.execute(status -> {
            var byTenant = subscriptions.findAllWithPrograms().stream().collect(Collectors.groupingBy(s -> s.getTenant().getId()));
            var companies = tenants.findAll().stream()
                    .collect(Collectors.toUnmodifiableMap(Tenant::getCode, t -> Company.of(t, byTenant.getOrDefault(t.getId(), List.of()))));
            var all = programs.findAllByOrderByName();
            var states = all.stream().collect(Collectors.toUnmodifiableMap(Program::getCode, p -> new ProgramState(p.isSold(), p.isActive())));
            var names = all.stream().filter(p -> !p.isOwn()).collect(Collectors.toUnmodifiableMap(Program::getCode, Program::getName));
            var aliases = all.stream().filter(p -> p.getAlias() != null).collect(Collectors.toUnmodifiableMap(Program::getCode, Program::getAlias));
            var urls = all.stream().filter(p -> p.getUrl() != null).collect(Collectors.toUnmodifiableMap(Program::getCode, Program::getUrl));
            var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
            var release = new Release(all.stream().filter(p -> !p.isOwn()).map(Program::getCode).collect(Collectors.toUnmodifiableSet()),
                    all.stream().filter(p -> !p.isOwn()).flatMap(p -> buttons.getOrDefault(p.getCode(), List.of()).stream())
                            .map(c -> new ProgramButton(c.getProgramCode(), c.getCode())).collect(Collectors.toUnmodifiableSet()));
            var added = all.stream().filter(Program::isOwn).map(p -> new AddedProgram(p.getCode(), p.getName(), p.getNames(), p.getSortOrder(), buttons.getOrDefault(p.getCode(), List.of())
                    .stream().map(ButtonsOfPrograms::toControl).toList())).toList();
            var ofScreens = all.stream().flatMap(p -> screens.of(p, buttons.getOrDefault(p.getCode(), List.of())).stream()).toList();
            var codes = all.stream().collect(Collectors.toMap(Program::getId, Program::getCode));
            var ofRecords = rules.findLatest().stream().collect(Collectors.toUnmodifiableMap(r -> codes.get(r.getProgramId()), r -> r.getRules().rules()));
            return new Snapshot(companies, states, names, aliases, urls, release, added, ofScreens, settings.findAll().stream().map(MenuSetting::values).toList(),
                    ofRecords);
        });
        merge();
        outdated = false;
    }

    /** Called inside the transaction that changes a name, a package, a subscription, a program or the menu. */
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
