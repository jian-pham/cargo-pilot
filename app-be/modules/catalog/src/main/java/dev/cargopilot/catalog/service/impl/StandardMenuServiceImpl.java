package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.entity.MenuSetting;
import dev.cargopilot.catalog.repository.SoldProgramRepository;
import dev.cargopilot.catalog.repository.StandardMenuRepository;
import dev.cargopilot.catalog.service.StandardMenuService;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.platform.api.MenuChange;
import dev.cargopilot.platform.api.MenuEntry;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.MenuTree;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class StandardMenuServiceImpl implements StandardMenuService {
    private final StandardMenuRepository settings;
    private final SoldProgramRepository programs;
    private final ProgramVersions versions;
    private final CatalogCopy copy;
    private final AuditTrail audit;
    private final Languages languages;

    StandardMenuServiceImpl(StandardMenuRepository settings, SoldProgramRepository programs, ProgramVersions versions, CatalogCopy copy, AuditTrail audit,
            Languages languages) {
        this.settings = settings;
        this.programs = programs;
        this.versions = versions;
        this.copy = copy;
        this.audit = audit;
        this.languages = languages;
    }

    @Override
    public List<MenuEntry> entries() {
        var stored = settings.findAll();
        var versionOf = stored.stream().collect(Collectors.toMap(row -> List.of(row.values().kind(), row.values().code()), MenuSetting::getVersion));
        return layer(stored).entries((kind, code) -> versionOf.get(List.of(kind, code)));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public MenuEntry change(MenuKind kind, String code, MenuChange body) {
        var row = settings.findByKindAndCode(kind, code);
        MenuChange.checkVersion(body.version(), row.map(MenuSetting::getVersion).orElse(null));
        var had = layer(settings.findAll());
        var wanted = had.changed(kind, code, body);
        Integer version = null;
        if (wanted.isEmpty()) {
            row.ifPresent(settings::delete);
        } else {
            var changed = row.orElseGet(() -> new MenuSetting(kind, code));
            changed.set(wanted);
            version = settings.saveAndFlush(changed).getVersion();
        }
        return record(kind, code, had).entry(kind, code, version);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void remove(MenuKind kind, String code) {
        var had = layer(settings.findAll());
        had.requireRemovable(kind, code);
        settings.findByKindAndCode(kind, code).ifPresent(row -> {
            settings.delete(row);
            record(kind, code, had);
        });
    }

    /** Answers the menu as it is now. Nothing is written to the log when it is as before. */
    private MenuLayer record(MenuKind kind, String code, MenuLayer had) {
        settings.flush();
        var has = layer(settings.findAll());
        var before = had.tree().find(kind, code).orElse(null);
        var after = has.tree().find(kind, code).orElse(null);
        if (!Objects.equals(before, after)) {
            audit.add(AuditAction.CHANGE_MENU, null, AuditTrail.MenuFacts.of(before), AuditTrail.MenuFacts.of(after));
        }
        if (kind == MenuKind.PROGRAM && !sameNames(before, after)) {
            programs.findByCode(code).ifPresent(versions::increase);
        }
        copy.loadAfterCommit();
        return has;
    }

    private static boolean sameNames(MenuNode one, MenuNode other) {
        return one.name().equals(other.name()) && one.names().equals(other.names());
    }

    private MenuLayer layer(Collection<MenuSetting> stored) {
        MenuTree product = copy.product()
                .orElseThrow(() -> Problem.of(CommonError.UNAVAILABLE, "no database of a company could be opened since the start, and only those have the menu of the product"));
        return new MenuLayer(product, stored.stream().map(MenuSetting::values).toList(), MenuLayer.STANDARD_PREFIX, languages);
    }
}
