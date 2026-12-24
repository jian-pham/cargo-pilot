package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.dto.PackageUses;
import dev.cargopilot.catalog.dto.ProgramChange;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.entity.MenuSetting;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.mapper.ProgramMapper;
import dev.cargopilot.catalog.repository.SoldControlRepository;
import dev.cargopilot.catalog.repository.SoldProgramRepository;
import dev.cargopilot.catalog.repository.StandardMenuRepository;
import dev.cargopilot.catalog.service.ProgramService;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.MenuChange;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.MenuTree;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class ProgramServiceImpl implements ProgramService {
    private final SoldProgramRepository programs;
    private final SoldControlRepository controls;
    private final StandardMenuRepository settings;
    private final ProgramVersions versions;
    private final CatalogCopy copy;
    private final AuditTrail audit;
    private final ProgramMapper mapper;

    ProgramServiceImpl(SoldProgramRepository programs, SoldControlRepository controls, StandardMenuRepository settings, ProgramVersions versions, CatalogCopy copy,
            AuditTrail audit, ProgramMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.settings = settings;
        this.versions = versions;
        this.copy = copy;
        this.audit = audit;
        this.mapper = mapper;
    }

    @Override
    public List<SystemProgramResponse> list(Locale locale) {
        return answers(programs.findAllByOrderByNameEn(), locale);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse change(String code, ProgramChange body, Locale locale) {
        var program = programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
        Problem.checkVersion(body.version(), program.getVersion());
        if (Boolean.FALSE.equals(body.active()) && program.isFixed()) {
            throw Problem.of(CommonError.MENU_NEEDED, code + " cannot be turned off: a company needs it to manage itself");
        }
        var row = settings.findByKindAndCode(MenuKind.PROGRAM, code);
        var named = named(program, row);
        var before = AuditTrail.ProgramFacts.of(program, named);

        var wanted = layer(program, row).changed(MenuKind.PROGRAM, code, MenuChange.ofNames(body.nameEn(), body.nameVi()));
        if (wanted.isEmpty()) {
            row.ifPresent(settings::delete);
            row = Optional.empty();
        } else {
            var changed = row.orElseGet(() -> new MenuSetting(MenuKind.PROGRAM, code));
            changed.set(wanted);
            row = Optional.of(settings.saveAndFlush(changed));
        }
        if (body.active() != null) {
            program.setActive(body.active());
        }
        // Flushed here so that the answer carries the new version.
        programs.flush();
        var after = AuditTrail.ProgramFacts.of(program, named(program, row));
        if (!after.equals(before)) {
            if (after.active() == before.active()) {
                versions.increase(program);
            }
            audit.add(AuditAction.CHANGE_PROGRAM, null, before, after);
            copy.loadAfterCommit();
        }
        return answers(List.of(program), locale).getFirst();
    }

    private List<SystemProgramResponse> answers(List<Program> some, Locale locale) {
        var rows = settings.findAll().stream().filter(row -> row.values().kind() == MenuKind.PROGRAM).collect(Collectors.toMap(row -> row.values().code(), row -> row));
        var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var uses = programs.countPackages().stream().collect(Collectors.toMap(PackageUses::program, PackageUses::packages));
        return some.stream().map(program -> mapper.toResponse(program, named(program, Optional.ofNullable(rows.get(program.getCode()))),
                uses.getOrDefault(program.getCode(), 0L), buttons.getOrDefault(program.getCode(), List.of()), locale)).toList();
    }

    private static MenuNode named(Program program, Optional<MenuSetting> row) {
        return layer(program, row).tree().find(MenuKind.PROGRAM, program.getCode()).orElseThrow();
    }

    /**
     * The program alone, without its place in the menu, which is known only after a company's database was opened. A place that was
     * set stays stored: this changes the names only.
     */
    private static MenuLayer layer(Program program, Optional<MenuSetting> row) {
        var product = new MenuNode(MenuKind.PROGRAM, program.getCode(), null, program.getNameEn(), program.getNameVi(), null, 0, false);
        return new MenuLayer(MenuTree.of(List.of(product)), row.map(MenuSetting::values).stream().toList(), MenuLayer.STANDARD_PREFIX);
    }
}
