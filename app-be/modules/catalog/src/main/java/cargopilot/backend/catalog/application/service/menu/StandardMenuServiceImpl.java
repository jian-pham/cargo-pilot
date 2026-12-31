package cargopilot.backend.catalog.application.service.menu;

import cargopilot.backend.catalog.application.port.in.StandardMenuService;
import cargopilot.backend.catalog.application.port.out.StandardMenuStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.copy.CatalogCopy;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.MenuSetting;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.platform.api.MenuChange;
import cargopilot.backend.platform.api.MenuChanges;
import cargopilot.backend.platform.api.MenuEntry;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.api.MenuLayer;
import cargopilot.backend.platform.api.MenuTree;
import cargopilot.backend.platform.api.MenuValues;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.function.BiFunction;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class StandardMenuServiceImpl implements StandardMenuService {
    private final StandardMenuStore settings;
    private final CatalogCopy copy;
    private final CatalogReload reload;
    private final AuditTrail audit;
    private final Languages languages;

    StandardMenuServiceImpl(StandardMenuStore settings, CatalogCopy copy, CatalogReload reload, AuditTrail audit, Languages languages) {
        this.settings = settings;
        this.copy = copy;
        this.reload = reload;
        this.audit = audit;
        this.languages = languages;
    }

    @Override
    public List<MenuEntry> entries() {
        var stored = settings.findAll();
        return layer(stored).entries(versionsOf(stored));
    }

    private static BiFunction<MenuKind, String, Integer> versionsOf(List<MenuSetting> stored) {
        var versionOf = stored.stream().collect(Collectors.toMap(row -> List.of(row.values().kind(), row.values().code()), MenuSetting::getVersion));
        return (kind, code) -> versionOf.get(List.of(kind, code));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public MenuEntry change(MenuKind kind, String code, MenuChange body) {
        MenuChange.checkVersion(body.version(), settings.findByKindAndCode(kind, code).map(MenuSetting::getVersion).orElse(null));
        var had = layer(settings.findAll());
        return store(had, List.of(had.changed(kind, code, body))).getFirst();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<MenuEntry> save(MenuChanges body) {
        var stored = settings.findAll();
        var had = layer(stored);
        return store(had, had.changed(body, versionsOf(stored)));
    }

    private List<MenuEntry> store(MenuLayer had, List<MenuValues> wanted) {
        for (MenuValues values : wanted) {
            var row = settings.findByKindAndCode(values.kind(), values.code());
            if (values.isEmpty()) {
                row.ifPresent(settings::delete);
            } else {
                var changed = row.orElseGet(() -> new MenuSetting(values.kind(), values.code()));
                changed.set(values);
                settings.save(changed);
            }
        }
        // Flushed here so that the answer carries the new versions.
        settings.flush();
        var stored = settings.findAll();
        var has = layer(stored);
        var versions = versionsOf(stored);
        wanted.forEach(one -> record(one.kind(), one.code(), had, has));
        // Those that were deleted are not there any more.
        return wanted.stream().filter(one -> has.tree().find(one.kind(), one.code()).isPresent()).map(one -> has.entry(one.kind(), one.code(), versions.apply(one.kind(), one.code()))).toList();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void remove(MenuKind kind, String code) {
        var had = layer(settings.findAll());
        var left = had.reset(kind, code);
        settings.findByKindAndCode(kind, code).ifPresent(row -> {
            if (left.isEmpty()) {
                settings.delete(row);
            } else {
                row.set(left);
            }
            settings.flush();
            record(kind, code, had, layer(settings.findAll()));
        });
    }

    /** Nothing is written to the log when the entry is as before. */
    private void record(MenuKind kind, String code, MenuLayer had, MenuLayer has) {
        var before = had.tree().find(kind, code).orElse(null);
        var after = has.tree().find(kind, code).orElse(null);
        if (!Objects.equals(before, after)) {
            audit.add(AuditAction.CHANGE_MENU, null, MenuFacts.of(before), MenuFacts.of(after));
        }
        reload.loadAfterCommit();
    }

    private MenuLayer layer(Collection<MenuSetting> stored) {
        MenuTree product = copy.product()
                .orElseThrow(() -> Problem.of(CommonError.UNAVAILABLE, "no database of a company could be opened since the start, and only those have the menu of the product"));
        return new MenuLayer(product, stored.stream().map(MenuSetting::values).toList(), MenuLayer.STANDARD_PREFIX, languages);
    }
}
