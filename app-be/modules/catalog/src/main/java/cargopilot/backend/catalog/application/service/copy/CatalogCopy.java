package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.catalog.application.port.in.KnownCompanies;
import cargopilot.backend.catalog.application.port.in.ReleaseCheck;
import cargopilot.backend.catalog.application.service.copy.Snapshot.ProgramState;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.rules.port.RuleSource;
import cargopilot.backend.common.tenancy.PackageUse;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantPackages;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.MenuTree;
import cargopilot.backend.platform.api.ProductMenuService.Product;
import cargopilot.backend.platform.api.ScreenButton;
import cargopilot.backend.platform.api.StandardMenu;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import org.springframework.stereotype.Component;

/**
 * The names and subscriptions of all companies, the programs that are on, and the standard menu, in memory, so that a request costs no
 * catalog query. {@link CatalogReload} reads it again whenever one changes.
 */
@Component
public class CatalogCopy implements TenantPackages, StandardMenu, RuleSource, CompanyLogic, KnownCompanies, ReleaseCheck {
    private final SnapshotReader reader;
    private final ProductMenu products = new ProductMenu();
    private volatile Snapshot now = Snapshot.EMPTY;

    CatalogCopy(SnapshotReader reader) {
        this.reader = reader;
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
        return company == null ? Company.NO_SUBSCRIPTION : company.subscriptionOn(LocalDate.now(company.zone()));
    }

    @Override
    public String nameOf(String tenant) {
        return known(tenant, Company::name);
    }

    @Override
    public ZoneId zoneOf(String tenant) {
        return known(tenant, Company::zone);
    }

    @Override
    public String currencyOf(String tenant) {
        return known(tenant, Company::currency);
    }

    private <T> T known(String tenant, Function<Company, T> what) {
        var company = tenant == null ? null : now.companies().get(tenant);
        return company == null ? null : what.apply(company);
    }

    @Override
    public Map<String, String> chosen(String tenant) {
        var logic = known(tenant, Company::logic);
        if (logic == null) {
            throw new IllegalStateException("no company " + tenant);
        }
        return logic;
    }

    /** The catalog saves records of its own, for no company. */
    @Override
    public List<String> orderOf(String record) {
        var orders = known(TenantContext.current(), Company::stepOrders);
        return orders == null ? List.of() : orders.getOrDefault(record, List.of());
    }

    @Override
    public String countryOf(String tenant) {
        return known(tenant, Company::country);
    }

    @Override
    public <T> T get(LogicOption<T> option) {
        String tenant = TenantContext.current();
        String value = chosen(tenant).get(option.name());
        return value == null ? option.initialIn(countryOf(tenant))
                : option.read(value).orElseThrow(() -> new IllegalStateException(tenant + " has " + value + " for " + option + ", which this version does not know"));
    }

    @Override
    public MenuTree menu() {
        return products.standard();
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
        return products.product();
    }

    /** Whether each company's database has this program, built or not. False until one was opened. */
    public boolean isOfProduct(String program) {
        return products.has(program);
    }

    @Override
    public synchronized void compare(Product read) {
        products.compare(read, now);
    }

    /**
     * At the start, after the databases were opened. When some were read and all differ, the release itself is wrong and nothing may run.
     * When only one does, only that company is not served. One that could not be opened says nothing, and is compared later.
     */
    void mustHaveAgreed() {
        products.mustHaveAgreed();
    }

    /** One at a time: the last one to run then sees every change that was stored. */
    synchronized void load() {
        now = reader.read();
        products.merge(now);
    }
}
