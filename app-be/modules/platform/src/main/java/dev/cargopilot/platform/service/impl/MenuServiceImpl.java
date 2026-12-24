package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuChange;
import dev.cargopilot.platform.api.MenuEntry;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.dto.BoughtProgramResponse;
import dev.cargopilot.platform.entity.MenuSetting;
import dev.cargopilot.platform.entity.Program;
import dev.cargopilot.platform.entity.ProgramControl;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.MenuSettingRepository;
import dev.cargopilot.platform.repository.ProgramControlRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.service.MenuService;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class MenuServiceImpl implements MenuService {
    private final CompanyMenu menu;
    private final MenuSettingRepository settings;
    private final ProgramRepository programs;
    private final ProgramControlRepository controls;
    private final PackageCheck packages;
    private final ContextMapper mapper;

    MenuServiceImpl(CompanyMenu menu, MenuSettingRepository settings, ProgramRepository programs, ProgramControlRepository controls, PackageCheck packages,
            ContextMapper mapper) {
        this.menu = menu;
        this.settings = settings;
        this.programs = programs;
        this.controls = controls;
        this.packages = packages;
        this.mapper = mapper;
    }

    @Override
    public List<MenuEntry> entries() {
        var own = settings.findAll();
        var versions = own.stream().collect(Collectors.toMap(row -> List.of(row.values().kind(), row.values().code()), MenuSetting::getVersion));
        return menu.with(own).entries((kind, code) -> versions.get(List.of(kind, code)));
    }

    @Override
    @Transactional
    public MenuEntry change(MenuKind kind, String code, MenuChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var row = settings.findByKindAndCode(kind, code);
        MenuChange.checkVersion(body.version(), row.map(MenuSetting::getVersion).orElse(null));
        var wanted = menu.with(settings.findAll()).changed(kind, code, body);
        Integer version = null;
        if (wanted.isEmpty()) {
            row.ifPresent(settings::delete);
        } else {
            var changed = row.orElseGet(() -> new MenuSetting(kind, code));
            changed.set(wanted);
            version = settings.saveAndFlush(changed).getVersion();
        }
        settings.flush();
        return menu.with(settings.findAll()).entry(kind, code, version);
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
        var usable = programs.findAll().stream().filter(Program::isBuilt).map(Program::getCode).filter(code -> packages.shows(caller.tenant(), code))
                .collect(Collectors.toSet());
        var ofProgram = controls.findAllByOrderBySortOrderAscIdAsc().stream().filter(control -> control.getProgramCode() != null)
                .collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var tree = menu.now();
        return tree.inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && usable.contains(node.code())).map(node -> {
            var group = tree.parent(node);
            return mapper.toBought(node, mapper.toArea(tree.parent(group), caller.locale()), mapper.toGroup(group, caller.locale()),
                    ofProgram.getOrDefault(node.code(), List.of()), caller.locale());
        }).toList();
    }
}
