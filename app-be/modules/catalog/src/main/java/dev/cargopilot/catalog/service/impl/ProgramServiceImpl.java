package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.dto.NewProgram;
import dev.cargopilot.catalog.dto.PackageUses;
import dev.cargopilot.catalog.dto.ProgramChange;
import dev.cargopilot.catalog.dto.ProgramChanges;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.entity.MenuSetting;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.mapper.ProgramMapper;
import dev.cargopilot.catalog.repository.SoldControlRepository;
import dev.cargopilot.catalog.repository.SoldProgramRepository;
import dev.cargopilot.catalog.repository.StandardMenuRepository;
import dev.cargopilot.catalog.repository.SubscriptionPackageRepository;
import dev.cargopilot.catalog.service.ProgramService;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.MenuChange;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.MenuTree;
import dev.cargopilot.platform.api.MenuValues;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class ProgramServiceImpl implements ProgramService {
    private static final int STEP = 10;

    private final SoldProgramRepository programs;
    private final SoldControlRepository controls;
    private final StandardMenuRepository settings;
    private final SubscriptionPackageRepository packages;
    private final OwnButtons buttons;
    private final ProgramVersions versions;
    private final CatalogCopy copy;
    private final AuditTrail audit;
    private final ProgramMapper mapper;
    private final Languages languages;

    ProgramServiceImpl(SoldProgramRepository programs, SoldControlRepository controls, StandardMenuRepository settings, SubscriptionPackageRepository packages,
            OwnButtons buttons, ProgramVersions versions, CatalogCopy copy, AuditTrail audit, ProgramMapper mapper, Languages languages) {
        this.programs = programs;
        this.controls = controls;
        this.settings = settings;
        this.packages = packages;
        this.buttons = buttons;
        this.versions = versions;
        this.copy = copy;
        this.audit = audit;
        this.mapper = mapper;
        this.languages = languages;
    }

    @Override
    public List<SystemProgramResponse> list() {
        var listed = programs.findAllByOrderByName();
        var codes = listed.stream().map(Program::getCode).collect(Collectors.toSet());
        // Empty until the database of a company was opened: only those have the menu of the product.
        var reserved = copy.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && !codes.contains(node.code())).map(mapper::toReserved);
        return Stream.concat(answers(listed).stream(), reserved).toList();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse change(String code, ProgramChange body) {
        var program = programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
        Problem.checkVersion(body.version(), program.getVersion());
        apply(program, body);
        return answers(List.of(program)).getFirst();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<SystemProgramResponse> save(ProgramChanges body) {
        var known = programs.findAllByOrderByName().stream().collect(Collectors.toMap(Program::getCode, Function.identity()));
        check(body, known);
        body.changed().forEach(row -> apply(known.get(row.code()), row.change()));
        body.deleted().forEach(row -> remove(known.get(row.code())));
        return answers(body.changed().stream().map(row -> known.get(row.code())).toList());
    }

    /** Before anything is written, so that one answer names every row that is wrong. */
    private void check(ProgramChanges body, Map<String, Program> known) {
        var wrong = new ArrayList<FieldError>();
        var stale = new ArrayList<FieldError>();
        var seen = new HashSet<String>();
        for (int i = 0; i < body.changed().size(); i++) {
            var row = body.changed().get(i);
            var program = known.get(row.code());
            String name = "changed[" + i + "]";
            if (program == null || !seen.add(row.code())) {
                wrong.add(FieldError.of(name + ".code", FieldError.INVALID));
            } else if (program.getVersion() != row.version()) {
                stale.add(FieldError.of(name + ".version", FieldError.STALE));
            } else {
                try {
                    wanted(program, settings.findByKindAndCode(MenuKind.PROGRAM, row.code()), row.change());
                } catch (Problem refused) {
                    wrong.addAll(refused.inRow(name, "active"));
                }
            }
        }
        for (int i = 0; i < body.deleted().size(); i++) {
            var row = body.deleted().get(i);
            var program = known.get(row.code());
            String name = "deleted[" + i + "]";
            if (program == null || !seen.add(row.code())) {
                wrong.add(FieldError.of(name + ".code", FieldError.INVALID));
            } else if (program.getVersion() != row.version()) {
                stale.add(FieldError.of(name + ".version", FieldError.STALE));
            } else {
                try {
                    requireRemovable(program);
                } catch (Problem refused) {
                    wrong.addAll(refused.inRow(name, "code"));
                }
            }
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
    }

    /** The names to store, once the change is allowed. */
    private MenuValues wanted(Program program, Optional<MenuSetting> row, ProgramChange body) {
        String code = program.getCode();
        if (Boolean.FALSE.equals(body.active()) && program.isFixed()) {
            throw Problem.of(CommonError.MENU_NEEDED, code + " cannot be turned off: a company needs it to manage itself");
        }
        if (body.controls() != null && !program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "the buttons of " + code + " come with a release");
        }
        return layer(program, row).changed(MenuKind.PROGRAM, code, MenuChange.ofNames(body.name(), body.names()));
    }

    private void apply(Program program, ProgramChange body) {
        String code = program.getCode();
        var row = settings.findByKindAndCode(MenuKind.PROGRAM, code);
        var wanted = wanted(program, row, body);
        var named = named(program, row);
        var before = AuditTrail.ProgramFacts.of(program, named, controls.findByProgramCodeOrderBySortOrderAscIdAsc(code));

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
        if (body.controls() != null) {
            buttons.replace(code, body.controls());
        }
        // Flushed here so that the answer carries the new version.
        programs.flush();
        var after = AuditTrail.ProgramFacts.of(program, named(program, row), controls.findByProgramCodeOrderBySortOrderAscIdAsc(code));
        if (!after.equals(before)) {
            if (after.active() == before.active()) {
                versions.increase(program);
            }
            audit.add(AuditAction.CHANGE_PROGRAM, null, before, after);
            copy.loadAfterCommit();
        }
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse add(NewProgram body) {
        String code = body.code();
        String group = AddedProgram.groupOf(code);
        var product = copy.product().orElseThrow(() -> Problem.of(CommonError.UNAVAILABLE, "no database of a company could be opened since the start, and only those have the groups"));
        if (product.find(MenuKind.GROUP, group).isEmpty()) {
            throw Problem.field("code", FieldError.INVALID);
        }
        if (programs.findByCode(code).isPresent()) {
            throw Problem.of(CommonError.CONFLICT, "there is a program " + code);
        }
        // Set for a code that the product reserves, or before one of this code was deleted. What was typed now counts.
        settings.findByKindAndCode(MenuKind.PROGRAM, code).ifPresent(settings::delete);
        int last = copy.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && group.equals(node.parentCode()) && !node.code().equals(code))
                .mapToInt(MenuNode::sortOrder).max().orElse(0);
        var added = programs.saveAndFlush(new Program(code, MenuLayer.name(body.name()), Names.checked("names", Objects.requireNonNullElse(body.names(), Map.of()), Map.of(), languages), last + STEP));
        var its = buttons.replace(code, Objects.requireNonNullElse(body.controls(), List.of()));
        audit.add(AuditAction.ADD_PROGRAM, null, null, AuditTrail.ProgramFacts.of(added, named(added, Optional.empty()), its));
        copy.loadAfterCommit();
        return answers(List.of(added)).getFirst();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void delete(String code) {
        var program = programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
        requireRemovable(program);
        remove(program);
    }

    private void requireRemovable(Program program) {
        String code = program.getCode();
        if (!program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "a release brought " + code);
        }
        if (packages.existsByProgramsCode(code)) {
            throw Problem.of(CatalogError.PROGRAM_IN_PACKAGE, "a package has " + code);
        }
    }

    private void remove(Program program) {
        String code = program.getCode();
        var row = settings.findByKindAndCode(MenuKind.PROGRAM, code);
        audit.add(AuditAction.DELETE_PROGRAM, null, AuditTrail.ProgramFacts.of(program, named(program, row), controls.findByProgramCodeOrderBySortOrderAscIdAsc(code)), null);
        row.ifPresent(settings::delete);
        buttons.replace(code, List.of());
        programs.delete(program);
        programs.flush();
        copy.loadAfterCommit();
    }

    private List<SystemProgramResponse> answers(List<Program> some) {
        var rows = settings.findAll().stream().filter(row -> row.values().kind() == MenuKind.PROGRAM).collect(Collectors.toMap(row -> row.values().code(), row -> row));
        var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var uses = programs.countPackages().stream().collect(Collectors.toMap(PackageUses::program, PackageUses::packages));
        return some.stream().map(program -> mapper.toResponse(program, named(program, Optional.ofNullable(rows.get(program.getCode()))),
                uses.getOrDefault(program.getCode(), 0L), buttons.getOrDefault(program.getCode(), List.of()))).toList();
    }

    private MenuNode named(Program program, Optional<MenuSetting> row) {
        return layer(program, row).tree().find(MenuKind.PROGRAM, program.getCode()).orElseThrow();
    }

    /**
     * The program alone, without its place in the menu, which is known only after a company's database was opened. A place that was
     * set stays stored: this changes the names only.
     */
    private MenuLayer layer(Program program, Optional<MenuSetting> row) {
        var product = new MenuNode(MenuKind.PROGRAM, program.getCode(), null, program.getName(), program.getNames(), null, 0, false);
        return new MenuLayer(MenuTree.of(List.of(product)), row.map(MenuSetting::values).stream().toList(), MenuLayer.STANDARD_PREFIX, languages);
    }
}
