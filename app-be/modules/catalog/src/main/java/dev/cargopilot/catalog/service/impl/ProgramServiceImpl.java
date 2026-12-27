package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.dto.NewControl;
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
import dev.cargopilot.catalog.repository.StartingRoleRepository;
import dev.cargopilot.catalog.repository.SubscriptionPackageRepository;
import dev.cargopilot.catalog.service.ProgramService;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.MenuValues;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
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
    private final StartingRoleRepository roles;
    private final OwnButtons buttons;
    private final ProgramVersions versions;
    private final CatalogCopy copy;
    private final AuditTrail audit;
    private final ProgramMapper mapper;

    ProgramServiceImpl(SoldProgramRepository programs, SoldControlRepository controls, StandardMenuRepository settings, SubscriptionPackageRepository packages,
            StartingRoleRepository roles, OwnButtons buttons, ProgramVersions versions, CatalogCopy copy, AuditTrail audit, ProgramMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.settings = settings;
        this.packages = packages;
        this.roles = roles;
        this.buttons = buttons;
        this.versions = versions;
        this.copy = copy;
        this.audit = audit;
        this.mapper = mapper;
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
        var added = body.added().reversed().stream().map(row -> insert(row)).toList();
        body.deleted().forEach(row -> remove(known.get(row.code())));
        return answers(Stream.concat(added.reversed().stream(), body.changed().stream().map(row -> known.get(row.code()))).toList());
    }

    /** Before anything is written, so that one answer names every row that is wrong. */
    private void check(ProgramChanges body, Map<String, Program> known) {
        var wrong = new ArrayList<FieldError>();
        var stale = new ArrayList<FieldError>();
        var seen = new HashSet<String>();
        // Also those that other rows of this table take.
        var codes = new HashSet<>(known.keySet());
        var taken = new HashSet<String>();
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
                    check(program, row.change());
                    if (row.controls() != null) {
                        checkButtons(row.code(), row.controls(), taken);
                    }
                    if (row.newCode() != null && !codes.add(row.newCode()) && !row.newCode().equals(row.code())) {
                        wrong.add(FieldError.of(name + ".newCode", FieldError.IN_USE));
                    }
                } catch (Problem refused) {
                    wrong.addAll(refused.inRow(name, row.newCode() != null ? "newCode" : row.controls() != null && !program.isOwn() ? "controls" : "active"));
                }
            }
        }
        for (int i = 0; i < body.added().size(); i++) {
            var row = body.added().get(i);
            String name = "added[" + i + "]";
            try {
                requireGroup("code", row.code());
                if (!codes.add(row.code())) {
                    wrong.add(FieldError.of(name + ".code", FieldError.IN_USE));
                }
            } catch (Problem refused) {
                wrong.addAll(refused.inRow(name, "code"));
            }
            try {
                checkButtons(row.code(), buttonsOf(row), taken);
            } catch (Problem refused) {
                wrong.addAll(refused.inRow(name, "controls"));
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

    private void checkButtons(String program, List<NewControl> wanted, Set<String> taken) {
        buttons.check(program, wanted, taken);
        wanted.forEach(one -> taken.add(one.code()));
    }

    private static List<NewControl> buttonsOf(NewProgram body) {
        return Objects.requireNonNullElse(body.controls(), List.of());
    }

    private void check(Program program, ProgramChange body) {
        String code = program.getCode();
        MenuLayer.name(body.name());
        if (Boolean.FALSE.equals(body.active()) && program.isFixed()) {
            throw Problem.of(CommonError.MENU_NEEDED, code + " cannot be turned off: a company needs it to manage itself");
        }
        if (body.controls() != null && !program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "the buttons of " + code + " come with a release");
        }
        if (body.newCode() != null && !body.newCode().equals(code)) {
            // Packages know it by its id, so it may be in some.
            requireOwn(program);
            requireGroup("newCode", body.newCode());
        }
    }

    private void apply(Program program, ProgramChange body) {
        check(program, body);
        var before = factsOf(program);
        int version = program.getVersion();
        if (body.newCode() != null && !body.newCode().equals(program.getCode())) {
            requireFree(body.newCode());
            rename(program, body.newCode());
        }
        if (body.name() != null) {
            program.setName(MenuLayer.name(body.name()));
        }
        if (body.active() != null) {
            program.setActive(body.active());
        }
        if (body.page() != null) {
            program.setPage(body.page());
        }
        // Flushed here so that the answer carries the new version.
        programs.flush();
        if (body.controls() != null) {
            buttons.replace(program.getCode(), body.controls());
        }
        var after = factsOf(program);
        if (!after.equals(before)) {
            if (program.getVersion() == version) {
                versions.increase(program);
            }
            audit.add(AuditAction.CHANGE_PROGRAM, null, before, after);
            copy.loadAfterCommit();
        }
    }

    /** With its buttons, what starting roles have of it, and its place in the standard menu. */
    private void rename(Program program, String code) {
        String had = program.getCode();
        var its = controls.findByProgramCodeOrderBySortOrderAscIdAsc(had);
        boolean moves = !AddedProgram.groupOf(code).equals(AddedProgram.groupOf(had));
        program.rename(code, moves ? endOf(code) : program.getSortOrder());
        // Before the buttons: their key follows that of the program.
        programs.flush();
        its.forEach(control -> control.setProgramCode(code));
        roles.findAll().forEach(role -> role.renameProgram(had, code));
        forget(code);
        settings.findByKindAndCode(MenuKind.PROGRAM, had).ifPresent(row -> {
            var values = row.values();
            settings.delete(row);
            var moved = new MenuSetting(MenuKind.PROGRAM, code);
            // An order among the others of the old group says nothing in the new one.
            var order = moves && values.parentCode() == null ? null : values.sortOrder();
            moved.set(new MenuValues(MenuKind.PROGRAM, code, values.parentCode(), values.name(), values.names(), values.icon(), order, values.hidden()));
            if (!moved.values().isEmpty()) {
                settings.save(moved);
            }
        });
    }

    /** What the standard menu had set for a code that the product reserves, or for one that was deleted. */
    private void forget(String code) {
        settings.findByKindAndCode(MenuKind.PROGRAM, code).ifPresent(settings::delete);
        settings.flush();
    }

    private void requireFree(String code) {
        if (programs.findByCode(code).isPresent()) {
            throw Problem.of(CommonError.CONFLICT, "there is a program " + code);
        }
    }

    private void requireGroup(String field, String code) {
        var product = copy.product().orElseThrow(() -> Problem.of(CommonError.UNAVAILABLE, "no database of a company could be opened since the start, and only those have the groups"));
        if (product.find(MenuKind.GROUP, AddedProgram.groupOf(code)).isEmpty()) {
            throw Problem.field(field, FieldError.INVALID);
        }
    }

    /** The place after the last program of the group that the code names. */
    private int endOf(String code) {
        String group = AddedProgram.groupOf(code);
        var inMenu = copy.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && group.equals(node.parentCode()) && !node.code().equals(code)).map(MenuNode::sortOrder);
        // The menu in memory does not know those that the same save has added.
        var added = programs.findAllByOrderByName().stream().filter(one -> one.isOwn() && !one.getCode().equals(code) && group.equals(AddedProgram.groupOf(one.getCode()))).map(Program::getSortOrder);
        return Stream.concat(inMenu, added).mapToInt(Integer::intValue).max().orElse(0) + STEP;
    }

    private AuditTrail.ProgramFacts factsOf(Program program) {
        return AuditTrail.ProgramFacts.of(program, controls.findByProgramCodeOrderBySortOrderAscIdAsc(program.getCode()));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse add(NewProgram body) {
        return answers(List.of(insert(body))).getFirst();
    }

    private Program insert(NewProgram body) {
        String code = body.code();
        requireGroup("code", code);
        requireFree(code);
        // What was typed now counts.
        forget(code);
        var program = new Program(code, MenuLayer.name(body.name()), endOf(code));
        program.setPage(body.page());
        var added = programs.saveAndFlush(program);
        buttons.replace(code, buttonsOf(body));
        audit.add(AuditAction.ADD_PROGRAM, null, null, factsOf(added));
        copy.loadAfterCommit();
        return added;
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void delete(String code) {
        var program = programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
        requireRemovable(program);
        remove(program);
    }

    private static void requireOwn(Program program) {
        if (!program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "a release brought " + program.getCode());
        }
    }

    private void requireRemovable(Program program) {
        String code = program.getCode();
        requireOwn(program);
        if (packages.existsByProgramsCode(code)) {
            throw Problem.of(CatalogError.PROGRAM_IN_PACKAGE, "a package has " + code);
        }
    }

    private void remove(Program program) {
        String code = program.getCode();
        audit.add(AuditAction.DELETE_PROGRAM, null, factsOf(program), null);
        forget(code);
        buttons.replace(code, List.of());
        programs.delete(program);
        programs.flush();
        copy.loadAfterCommit();
    }

    private List<SystemProgramResponse> answers(List<Program> some) {
        var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var uses = programs.countPackages().stream().collect(Collectors.toMap(PackageUses::program, PackageUses::packages));
        return some.stream().map(program -> mapper.toResponse(program, uses.getOrDefault(program.getCode(), 0L), buttons.getOrDefault(program.getCode(), List.of()))).toList();
    }
}
