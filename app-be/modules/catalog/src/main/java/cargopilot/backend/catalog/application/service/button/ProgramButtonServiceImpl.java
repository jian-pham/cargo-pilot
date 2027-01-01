package cargopilot.backend.catalog.application.service.button;

import cargopilot.backend.catalog.application.dto.program.ButtonsChange;
import cargopilot.backend.catalog.application.dto.program.ProgramButtonsResponse;
import cargopilot.backend.catalog.application.mapper.ProgramMapper;
import cargopilot.backend.catalog.application.port.in.ProgramButtonService;
import cargopilot.backend.catalog.application.port.out.ProgramVersions;
import cargopilot.backend.catalog.application.port.out.SoldControlStore;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.port.out.StartingRoleStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.application.service.program.util.OwnButtons;
import cargopilot.backend.catalog.application.service.program.util.ProgramFacts;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.api.ButtonValues;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.PageDeclaration;
import cargopilot.backend.platform.api.ScreenButton;
import cargopilot.backend.platform.api.ScreenButtons;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class ProgramButtonServiceImpl implements ProgramButtonService {
    /** What the page of a program brings, for the rights that the program has now. {@code thing} is null when it has none. */
    private record Brought(PageDeclaration page, List<MenuControl> menu, String thing, Map<String, ButtonValues> buttons) {}

    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final StartingRoleStore roles;
    private final ButtonsOfPrograms screens;
    private final OwnButtons plain;
    private final ButtonRules rules;
    private final ProgramVersions versions;
    private final CatalogReload reload;
    private final AuditTrail audit;
    private final ProgramMapper mapper;

    ProgramButtonServiceImpl(SoldProgramStore programs, SoldControlStore controls, StartingRoleStore roles, ButtonsOfPrograms screens, OwnButtons plain,
            ButtonRules rules, ProgramVersions versions, CatalogReload reload, AuditTrail audit, ProgramMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.roles = roles;
        this.screens = screens;
        this.plain = plain;
        this.rules = rules;
        this.versions = versions;
        this.reload = reload;
        this.audit = audit;
        this.mapper = mapper;
    }

    @Override
    public ProgramButtonsResponse buttons(String program) {
        return answer(existing(program));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public ProgramButtonsResponse change(String code, ButtonsChange body) {
        var program = existing(code);
        Problem.checkVersion(body.version(), program.getVersion());
        if (body.controls() != null && !program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "the rights of " + code + " come with a release");
        }
        var before = ProgramFacts.of(program, its(code));
        var had = screens.of(program, its(code));
        if (body.controls() != null) {
            plain.replace(code, body.controls());
        }
        int version = program.getVersion();
        program.setButtons(rules.checked(body.groups(), body.buttons(), allowed(program, had)));
        // Flushed here so that the answer carries the new version.
        programs.flush();
        var after = ProgramFacts.of(program, its(code));
        if (!after.equals(before)) {
            if (program.getVersion() == version) {
                versions.increase(program);
            }
            takeAwayGone(program, had);
            audit.add(AuditAction.CHANGE_PROGRAM, null, before, after);
            reload.loadAfterCommit();
        }
        return answer(program);
    }

    private Brought broughtTo(Program program, List<ProgramControl> its) {
        var menu = its.stream().map(ButtonsOfPrograms::toControl).toList();
        var page = screens.pageOf(program);
        String thing = ScreenButtons.thingOf(menu.stream().map(MenuControl::code).toList()).orElse(null);
        return new Brought(page, menu, thing, thing == null ? Map.of() : ScreenButtons.broughtBy(page, thing, menu));
    }

    private ButtonRules.Allowed allowed(Program program, List<ScreenButton> had) {
        var brought = broughtTo(program, its(program.getCode()));
        return new ButtonRules.Allowed(brought.thing(), brought.page(), brought.buttons(),
                had.stream().map(ScreenButton::values).collect(Collectors.toMap(ButtonValues::id, Function.identity())),
                brought.menu().stream().map(control -> control.code().substring(control.code().indexOf(':') + 1)).collect(Collectors.toSet()),
                programs.findAllByOrderByName().stream().map(Program::getCode).collect(Collectors.toSet()));
    }

    /** One that is only not shown for now keeps its place in the roles. */
    private void takeAwayGone(Program program, List<ScreenButton> had) {
        Set<String> now = screens.of(program, its(program.getCode())).stream().map(ScreenButton::code).collect(Collectors.toSet());
        var gone = had.stream().map(ScreenButton::code).filter(code -> !now.contains(code)).toList();
        if (!gone.isEmpty()) {
            roles.findAll().forEach(role -> role.takeAway(program.getCode(), gone));
        }
    }

    private ProgramButtonsResponse answer(Program program) {
        var its = its(program.getCode());
        var brought = broughtTo(program, its);
        var page = brought.page();
        var functions = page.functions().stream().filter(function -> brought.thing() != null && ScreenButtons.canCall(function, brought.thing()))
                .map(function -> new ProgramButtonsResponse.Callable(function.name(), function.places())).toList();
        return new ProgramButtonsResponse(program.getCode(), program.getVersion(), its.stream().map(mapper::toButton).toList(), page.places(), page.fields(), functions,
                program.getButtons().groups(), screens.of(program, its).stream()
                        .map(button -> new ProgramButtonsResponse.SetButton(button.code(), button.missing(), button.values(), brought.buttons().get(button.values().id()))).toList());
    }

    private List<ProgramControl> its(String program) {
        return controls.findByProgramCodeOrderBySortOrderAscIdAsc(program);
    }

    private Program existing(String code) {
        return programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
    }
}
