package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.catalog.application.port.out.ProgramRulesStore;
import cargopilot.backend.catalog.application.port.out.SoldControlStore;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.port.out.StandardMenuStore;
import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.copy.Snapshot.ProgramState;
import cargopilot.backend.catalog.application.service.copy.Snapshot.Release;
import cargopilot.backend.catalog.application.service.program.ButtonsOfPrograms;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.MenuSetting;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.ProgramButton;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Reads from the catalog what {@link CatalogCopy} holds. */
@Component
class SnapshotReader {
    private final TenantStore tenants;
    private final SubscriptionStore subscriptions;
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final StandardMenuStore settings;
    private final ButtonsOfPrograms screens;
    private final ProgramRulesStore rules;
    private final TransactionTemplate tx;

    SnapshotReader(TenantStore tenants, SubscriptionStore subscriptions, SoldProgramStore programs, SoldControlStore controls,
            StandardMenuStore settings, ButtonsOfPrograms screens, ProgramRulesStore rules, @Qualifier("catalog") PlatformTransactionManager transactions) {
        this.tenants = tenants;
        this.subscriptions = subscriptions;
        this.programs = programs;
        this.controls = controls;
        this.settings = settings;
        this.screens = screens;
        this.rules = rules;
        // Its own: it also runs right after a commit, while the transaction that ended is still in place.
        this.tx = CatalogDatabase.alwaysItsOwn(transactions);
        this.tx.setReadOnly(true);
    }

    Snapshot read() {
        return tx.execute(status -> {
            var companies = companies();
            var all = programs.findAllByOrderByName();
            var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
            var ofScreens = all.stream().flatMap(p -> screens.of(p, buttons.getOrDefault(p.getCode(), List.of())).stream()).toList();
            var ofRecords = latestRules(all);
            return new Snapshot(companies, byCode(all, p -> new ProgramState(p.isSold(), p.isActive())), byCode(all.stream().filter(p -> !p.isOwn()).toList(), Program::getName),
                    byCode(all.stream().filter(p -> p.getAlias() != null).toList(), Program::getAlias), byCode(all.stream().filter(p -> p.getUrl() != null).toList(), Program::getUrl),
                    release(all, buttons), added(all, buttons), ofScreens, settings.findAll().stream().map(MenuSetting::values).toList(), ofRecords);
        });
    }

    private Map<String, Company> companies() {
        var byTenant = subscriptions.findAllWithPrograms().stream().collect(Collectors.groupingBy(s -> s.getTenant().getId()));
        return tenants.findAll().stream().collect(Collectors.toUnmodifiableMap(Tenant::getCode, t -> Company.of(t, byTenant.getOrDefault(t.getId(), List.of()))));
    }

    private static <T> Map<String, T> byCode(List<Program> some, Function<Program, T> value) {
        return some.stream().collect(Collectors.toUnmodifiableMap(Program::getCode, value));
    }

    private static Release release(List<Program> all, Map<String, List<ProgramControl>> buttons) {
        var ofProduct = all.stream().filter(p -> !p.isOwn()).toList();
        return new Release(ofProduct.stream().map(Program::getCode).collect(Collectors.toUnmodifiableSet()),
                ofProduct.stream().flatMap(p -> buttons.getOrDefault(p.getCode(), List.of()).stream())
                        .map(c -> new ProgramButton(c.getProgramCode(), c.getCode())).collect(Collectors.toUnmodifiableSet()));
    }

    private static List<AddedProgram> added(List<Program> all, Map<String, List<ProgramControl>> buttons) {
        return all.stream().filter(Program::isOwn).map(p -> new AddedProgram(p.getCode(), p.getName(), p.getNames(), p.getSortOrder(),
                buttons.getOrDefault(p.getCode(), List.of()).stream().map(ButtonsOfPrograms::toControl).toList())).toList();
    }

    private Map<String, List<Rule>> latestRules(List<Program> all) {
        var codes = all.stream().collect(Collectors.toMap(Program::getId, Program::getCode));
        return rules.findLatest().stream().collect(Collectors.toUnmodifiableMap(r -> codes.get(r.getProgramId()), r -> r.getRules().rules()));
    }
}
