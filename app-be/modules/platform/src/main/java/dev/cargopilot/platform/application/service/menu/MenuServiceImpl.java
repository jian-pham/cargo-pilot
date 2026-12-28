package dev.cargopilot.platform.application.service.menu;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.MenuChange;
import dev.cargopilot.platform.api.MenuChanges;
import dev.cargopilot.platform.api.MenuEntry;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuValues;
import dev.cargopilot.platform.api.StandardMenu;
import dev.cargopilot.platform.application.dto.menu.BoughtProgramResponse;
import dev.cargopilot.platform.application.mapper.ContextMapper;
import dev.cargopilot.platform.application.port.in.MenuService;
import dev.cargopilot.platform.application.port.out.MenuSettingStore;
import dev.cargopilot.platform.application.port.out.ProgramStore;
import dev.cargopilot.platform.application.service.role.Controls;
import dev.cargopilot.platform.domain.model.MenuSetting;
import dev.cargopilot.platform.domain.model.Program;
import java.util.List;
import java.util.function.BiFunction;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class MenuServiceImpl implements MenuService {
    private final CompanyMenu menu;
    private final MenuSettingStore settings;
    private final ProgramStore programs;
    private final Controls controls;
    private final StandardMenu standard;
    private final PackageCheck packages;
    private final ContextMapper mapper;

    MenuServiceImpl(CompanyMenu menu, MenuSettingStore settings, ProgramStore programs, Controls controls, StandardMenu standard,
            PackageCheck packages, ContextMapper mapper) {
        this.menu = menu;
        this.settings = settings;
        this.programs = programs;
        this.controls = controls;
        this.standard = standard;
        this.packages = packages;
        this.mapper = mapper;
    }

    @Override
    public List<MenuEntry> entries() {
        var own = settings.findAll();
        return menu.with(own).entries(versions(own));
    }

    private static BiFunction<MenuKind, String, Integer> versions(List<MenuSetting> own) {
        var versions = own.stream().collect(Collectors.toMap(row -> List.of(row.values().kind(), row.values().code()), MenuSetting::getVersion));
        return (kind, code) -> versions.get(List.of(kind, code));
    }

    @Override
    @Transactional
    public MenuEntry change(MenuKind kind, String code, MenuChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        MenuChange.checkVersion(body.version(), settings.findByKindAndCode(kind, code).map(MenuSetting::getVersion).orElse(null));
        return store(List.of(menu.with(settings.findAll()).changed(kind, code, body))).getFirst();
    }

    @Override
    @Transactional
    public List<MenuEntry> save(MenuChanges body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var own = settings.findAll();
        return store(menu.with(own).changed(body, versions(own)));
    }

    private List<MenuEntry> store(List<MenuValues> wanted) {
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
        var own = settings.findAll();
        var layer = menu.with(own);
        var versions = versions(own);
        // Those that were deleted are not there any more.
        return wanted.stream().filter(one -> layer.tree().find(one.kind(), one.code()).isPresent()).map(one -> layer.entry(one.kind(), one.code(), versions.apply(one.kind(), one.code()))).toList();
    }

    @Override
    @Transactional
    public void remove(MenuKind kind, String code, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        menu.with(settings.findAll()).requireRemovable(kind, code);
        settings.findByKindAndCode(kind, code).ifPresent(settings::delete);
    }

    @Override
    @Transactional
    public void removeAll(RequestContext caller) {
        packages.requireSaving(caller.tenant());
        // Row by row, never by one query: the history hears only of those.
        settings.deleteAll(settings.findAll());
    }

    @Override
    public List<BoughtProgramResponse> programs(RequestContext caller) {
        var usable = Stream.concat(programs.findAll().stream().filter(Program::isBuilt).map(Program::getCode), standard.added().stream().map(AddedProgram::code)).filter(code -> packages.shows(caller.tenant(), code))
                .collect(Collectors.toSet());
        var ofProgram = controls.byProgram();
        var tree = menu.now();
        return tree.inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && usable.contains(node.code())).map(node -> {
            var group = tree.parent(node);
            return mapper.toBought(node, mapper.toArea(tree.parent(group), caller.locale()), mapper.toGroup(group, caller.locale()),
                    ofProgram.getOrDefault(node.code(), List.of()), caller.locale());
        }).toList();
    }
}
