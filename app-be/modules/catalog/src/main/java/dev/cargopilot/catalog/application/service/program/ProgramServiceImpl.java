package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.application.dto.program.ChangedProgram;
import dev.cargopilot.catalog.application.dto.program.NewControl;
import dev.cargopilot.catalog.application.dto.program.NewProgram;
import dev.cargopilot.catalog.application.dto.program.ProgramChange;
import dev.cargopilot.catalog.application.dto.program.ProgramChanges;
import dev.cargopilot.catalog.application.dto.program.SystemProgramResponse;
import dev.cargopilot.catalog.application.dto.subscription.PackageUses;
import dev.cargopilot.catalog.application.mapper.ProgramMapper;
import dev.cargopilot.catalog.application.port.in.ProgramService;
import dev.cargopilot.catalog.application.port.out.SoldControlStore;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.StandardMenuStore;
import dev.cargopilot.catalog.application.port.out.StartingRoleStore;
import dev.cargopilot.catalog.application.port.out.SubscriptionPackageStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy;
import dev.cargopilot.catalog.application.service.role.AllowedControls;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.catalog.domain.error.CatalogError;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.MenuSetting;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.ProgramControl;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.ButtonSettings;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.MenuValues;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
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

    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final StandardMenuStore settings;
    private final SubscriptionPackageStore packages;
    private final StartingRoleStore roles;
    private final OwnButtons buttons;
    private final AllowedControls allowed;
    private final ProgramVersions versions;
    private final CatalogCopy copy;
    private final AuditTrail audit;
    private final ProgramMapper mapper;

    ProgramServiceImpl(SoldProgramStore programs, SoldControlStore controls, StandardMenuStore settings, SubscriptionPackageStore packages,
            StartingRoleStore roles, OwnButtons buttons, AllowedControls allowed, ProgramVersions versions, CatalogCopy copy, AuditTrail audit, ProgramMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.settings = settings;
        this.packages = packages;
        this.roles = roles;
        this.buttons = buttons;
        this.allowed = allowed;
        this.versions = versions;
        this.copy = copy;
        this.audit = audit;
        this.mapper = mapper;
    }

    @Override
    public List<SystemProgramResponse> list() {
        var listed = programs.findAllByOrderByName();
        var codes = listed.stream().map(Program::getCode).collect(Collectors.toSet());
        return Stream.concat(answers(listed).stream(), reserved(codes).values().stream().map(mapper::toReserved)).toList();
    }

    /** By code, in the order of the menu. Empty until the database of a company was opened: only those have the menu of the product. */
    private Map<String, MenuNode> reserved(Set<String> known) {
        return copy.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && !known.contains(node.code()))
                .collect(Collectors.toMap(MenuNode::code, Function.identity(), (one, other) -> one, LinkedHashMap::new));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse change(String code, ProgramChange body) {
        var program = programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
        Problem.checkVersion(body.version(), program.getVersion());
        requireFreeUrl(body.url(), code);
        requireFreeCode("newCode", body.newCode(), code);
        apply(program, body);
        return answers(List.of(program)).getFirst();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<SystemProgramResponse> save(ProgramChanges body) {
        var known = programs.findAllByOrderByName().stream().collect(Collectors.toMap(Program::getCode, Function.identity()));
        check(body, known);
        var reserved = reserved(known.keySet());
        body.changed().forEach(row -> {
            if (known.containsKey(row.code())) {
                apply(known.get(row.code()), row.change());
            } else {
                known.put(row.code(), takeOver(row, reserved.get(row.code())));
            }
        });
        var added = body.added().reversed().stream().map(row -> insert(row)).toList();
        body.deleted().forEach(row -> remove(known.get(row.code())));
        return answers(Stream.concat(added.reversed().stream(), body.changed().stream().map(row -> known.get(row.code()))).toList());
    }

    /** Before anything is written, so that one answer names every row that is wrong. */
    private void check(ProgramChanges body, Map<String, Program> known) {
        var wrong = new ArrayList<FieldError>();
        var stale = new ArrayList<FieldError>();
        var seen = new HashSet<String>();
        var reserved = reserved(known.keySet());
        // Also those that other rows of this table take.
        var codes = new HashSet<>(known.keySet());
        var taken = new HashSet<String>();
        for (int i = 0; i < body.changed().size(); i++) {
            var row = body.changed().get(i);
            var program = known.get(row.code());
            String name = "changed[" + i + "]";
            boolean takesOver = program == null && row.version() == null && reserved.containsKey(row.code());
            if (program == null && !takesOver || !seen.add(row.code())) {
                wrong.add(FieldError.of(name + ".code", FieldError.INVALID));
            } else if (takesOver) {
                checkReserved(name, row, codes, taken, wrong);
            } else if (!Objects.equals(program.getVersion(), row.version())) {
                stale.add(FieldError.of(name + ".version", FieldError.STALE));
            } else {
                try {
                    check(program, row.change());
                    if (row.controls() != null) {
                        checkButtons(row.code(), row.controls(), taken);
                    }
                    if (renames(program, row.newCode()) && !codes.add(row.newCode())) {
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
        checkUrls(body, known, wrong);
        checkCodes(body, known, reserved.keySet(), wrong);
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
    }

    /** One that the product only reserves gets what a new program gets. */
    private void checkReserved(String name, ChangedProgram row, Set<String> codes, Set<String> taken, List<FieldError> wrong) {
        if (!codes.add(row.code())) {
            wrong.add(FieldError.of(name + ".code", FieldError.IN_USE));
        }
        try {
            MenuLayer.name(row.name());
            checkButtons(row.code(), Objects.requireNonNullElse(row.controls(), List.of()), taken);
        } catch (Problem refused) {
            wrong.addAll(refused.inRow(name, "controls"));
        }
    }

    /** As they are after the save, so that two programs can change places. */
    private static void checkUrls(ProgramChanges body, Map<String, Program> known, List<FieldError> wrong) {
        var urls = new HashMap<String, String>();
        known.values().forEach(program -> urls.put(program.getCode(), Objects.requireNonNullElse(program.getUrl(), "")));
        body.changed().stream().filter(row -> row.url() != null).forEach(row -> urls.put(row.code(), row.url()));
        body.deleted().forEach(row -> urls.remove(row.code()));
        var all = Stream.concat(urls.values().stream(), body.added().stream().map(NewProgram::url).filter(Objects::nonNull)).toList();
        for (int i = 0; i < body.changed().size(); i++) {
            checkUrl("changed[" + i + "].url", body.changed().get(i).url(), all, wrong);
        }
        for (int i = 0; i < body.added().size(); i++) {
            checkUrl("added[" + i + "].url", body.added().get(i).url(), all, wrong);
        }
    }

    /** The codes that are shown, as they are after the save. An added program may take one that the product only reserves. */
    private void checkCodes(ProgramChanges body, Map<String, Program> known, Set<String> reserved, List<FieldError> wrong) {
        var shown = new HashMap<String, String>();
        reserved.forEach(code -> shown.put(code, code));
        known.values().forEach(program -> shown.put(program.getCode(), program.getShownCode()));
        body.changed().stream().filter(row -> row.newCode() != null).forEach(row -> {
            shown.put(row.code(), row.newCode());
            if (known.containsKey(row.code()) && renames(known.get(row.code()), row.newCode()) && reserved.contains(row.newCode())) {
                shown.remove(row.newCode());
            }
        });
        body.deleted().forEach(row -> shown.remove(row.code()));
        body.added().stream().map(NewProgram::code).filter(reserved::contains).forEach(shown::remove);
        var all = Stream.concat(shown.values().stream(), body.added().stream().map(NewProgram::code)).toList();
        for (int i = 0; i < body.changed().size(); i++) {
            checkCode("changed[" + i + "].newCode", body.changed().get(i).newCode(), all, wrong);
        }
        for (int i = 0; i < body.added().size(); i++) {
            // Two that are added with one code were found before.
            String code = body.added().get(i).code();
            checkCode("added[" + i + "].code", code, Stream.concat(shown.values().stream(), Stream.of(code)).toList(), wrong);
        }
    }

    private static void checkCode(String field, String code, List<String> all, List<FieldError> wrong) {
        if (code != null && Collections.frequency(all, code) > 1 && wrong.stream().noneMatch(error -> error.name().equals(field))) {
            wrong.add(FieldError.of(field, FieldError.IN_USE));
        }
    }

    private static void checkUrl(String field, String url, List<String> all, List<FieldError> wrong) {
        if (url != null && !url.isEmpty() && Collections.frequency(all, url) > 1) {
            wrong.add(FieldError.of(field, FieldError.IN_USE));
        }
    }

    /** @param code of the program that may have it */
    private void requireFreeUrl(String url, String code) {
        if (url != null && !url.isEmpty() && programs.findAllByOrderByName().stream().anyMatch(other -> url.equals(other.getUrl()) && !other.getCode().equals(code))) {
            throw Problem.field("url", FieldError.IN_USE);
        }
    }

    /** @param code of the program that may show it */
    private void requireFreeCode(String field, String wanted, String code) {
        if (wanted != null && programs.findAllByOrderByName().stream().anyMatch(other -> wanted.equals(other.getShownCode()) && !other.getCode().equals(code))) {
            throw Problem.field(field, FieldError.IN_USE);
        }
    }

    /**
     * Whether this code becomes that of the program itself. The database of each company has one of the product, and one that it reserves would come
     * back as a second line, so those get an alias. So does one that takes over what another program was called before, which still has it inside.
     */
    private boolean renames(Program program, String newCode) {
        return newCode != null && !newCode.equals(program.getShownCode()) && !newCode.equals(program.getCode()) && program.isOwn() && !copy.isOfProduct(program.getCode())
                && programs.findByCode(newCode).isEmpty();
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
        if (renames(program, body.newCode())) {
            // Packages know it by its id, so it may be in some.
            requireGroup("newCode", body.newCode());
        }
    }

    private void apply(Program program, ProgramChange body) {
        check(program, body);
        var before = factsOf(program);
        int version = program.getVersion();
        if (renames(program, body.newCode())) {
            rename(program, body.newCode());
        } else if (body.newCode() != null) {
            program.setAlias(body.newCode());
        }
        if (body.name() != null) {
            program.setName(MenuLayer.name(body.name()));
        }
        if (body.active() != null) {
            program.setActive(body.active());
        }
        if (body.url() != null) {
            program.setUrl(body.url());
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
        // Buttons that open it.
        programs.findAllByOrderByName().forEach(other -> other.setButtons(new ButtonSettings(other.getButtons().groups(),
                other.getButtons().buttons().stream().map(button -> had.equals(button.target()) ? button.withTarget(code) : button).toList())));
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
        requireFreeUrl(body.url(), body.code());
        requireFreeCode("code", body.code(), body.code());
        return answers(List.of(insert(body))).getFirst();
    }

    private Program insert(NewProgram body) {
        String code = body.code();
        requireGroup("code", code);
        requireFree(code);
        // What was typed now counts.
        forget(code);
        return store(new Program(code, MenuLayer.name(body.name()), Map.of(), endOf(code)), body.url(), buttonsOf(body));
    }

    /**
     * The first change of a program that the product only reserves. What was not changed stays: its place and its names in other languages, and what the
     * standard menu had set for it.
     *
     * @param shown as the menu has it now
     */
    private Program takeOver(ChangedProgram row, MenuNode shown) {
        String code = row.code();
        var product = copy.product().flatMap(menu -> menu.find(MenuKind.PROGRAM, code)).orElse(shown);
        String typed = MenuLayer.name(row.name());
        if (typed != null) {
            settings.findByKindAndCode(MenuKind.PROGRAM, code).ifPresent(this::forgetName);
        }
        var program = new Program(code, typed != null ? typed : shown.name(), product.names(), product.sortOrder());
        program.setActive(Boolean.TRUE.equals(row.active()));
        program.setAlias(row.newCode());
        return store(program, row.url(), Objects.requireNonNullElse(row.controls(), List.of()));
    }

    /** So that the menu follows the main name. */
    private void forgetName(MenuSetting setting) {
        var had = setting.values();
        setting.set(new MenuValues(had.kind(), had.code(), had.parentCode(), null, had.names(), had.icon(), had.sortOrder(), had.hidden()));
        if (setting.values().isEmpty()) {
            settings.delete(setting);
        }
        settings.flush();
    }

    private Program store(Program program, String url, List<NewControl> its) {
        program.setUrl(url);
        var added = programs.saveAndFlush(program);
        buttons.replace(program.getCode(), its);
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
        var its = allowed.of(program, controls.findByProgramCodeOrderBySortOrderAscIdAsc(code)).stream().map(MenuControl::code).toList();
        roles.findAll().forEach(role -> role.takeAway(code, its));
        buttons.replace(code, List.of());
        programs.delete(program);
        programs.flush();
        copy.loadAfterCommit();
    }

    private List<SystemProgramResponse> answers(List<Program> some) {
        var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var uses = programs.countPackages().stream().collect(Collectors.toMap(PackageUses::program, PackageUses::packages));
        return some.stream().map(program -> mapper.toResponse(program, uses.getOrDefault(program.getCode(), 0L), buttons.getOrDefault(program.getCode(), List.of()),
                allowed.of(program, buttons.getOrDefault(program.getCode(), List.of())))).toList();
    }
}
