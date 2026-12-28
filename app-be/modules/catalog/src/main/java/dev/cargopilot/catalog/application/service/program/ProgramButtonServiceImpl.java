package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.application.dto.program.ButtonsChange;
import dev.cargopilot.catalog.application.dto.program.ProgramButtonsResponse;
import dev.cargopilot.catalog.application.mapper.ProgramMapper;
import dev.cargopilot.catalog.application.port.in.ProgramButtonService;
import dev.cargopilot.catalog.application.port.out.SoldControlStore;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.StartingRoleStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.catalog.domain.error.CatalogError;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.ProgramControl;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.ButtonValues;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.ScreenButton;
import dev.cargopilot.platform.api.ScreenButtons;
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
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final StartingRoleStore roles;
    private final ButtonsOfPrograms screens;
    private final OwnButtons plain;
    private final ButtonRules rules;
    private final ProgramVersions versions;
    private final CatalogCopy copy;
    private final AuditTrail audit;
    private final ProgramMapper mapper;

    ProgramButtonServiceImpl(SoldProgramStore programs, SoldControlStore controls, StartingRoleStore roles, ButtonsOfPrograms screens, OwnButtons plain,
            ButtonRules rules, ProgramVersions versions, CatalogCopy copy, AuditTrail audit, ProgramMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.roles = roles;
        this.screens = screens;
        this.plain = plain;
        this.rules = rules;
        this.versions = versions;
        this.copy = copy;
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
        var before = AuditTrail.ProgramFacts.of(program, its(code));
        var had = screens.of(program, its(code));
        if (body.controls() != null) {
            plain.replace(code, body.controls());
        }
        var menu = its(code).stream().map(ButtonsOfPrograms::toControl).toList();
        String thing = ScreenButtons.thingOf(menu.stream().map(MenuControl::code).toList()).orElse(null);
        var page = screens.pageOf(program);
        Map<String, ButtonValues> brought = thing == null ? Map.of() : ScreenButtons.broughtBy(page, thing, menu);
        int version = program.getVersion();
        program.setButtons(rules.checked(body.groups(), body.buttons(), new ButtonRules.Allowed(thing, page, brought,
                had.stream().map(ScreenButton::values).collect(Collectors.toMap(ButtonValues::id, Function.identity())),
                menu.stream().map(control -> control.code().substring(control.code().indexOf(':') + 1)).collect(Collectors.toSet()),
                programs.findAllByOrderByName().stream().map(Program::getCode).collect(Collectors.toSet()))));
        // Flushed here so that the answer carries the new version.
        programs.flush();
        var after = AuditTrail.ProgramFacts.of(program, its(code));
        if (!after.equals(before)) {
            if (program.getVersion() == version) {
                versions.increase(program);
            }
            takeAwayGone(program, had);
            audit.add(AuditAction.CHANGE_PROGRAM, null, before, after);
            copy.loadAfterCommit();
        }
        return answer(program);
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
        var menu = its.stream().map(ButtonsOfPrograms::toControl).toList();
        var page = screens.pageOf(program);
        String thing = ScreenButtons.thingOf(menu.stream().map(MenuControl::code).toList()).orElse(null);
        Map<String, ButtonValues> brought = thing == null ? Map.of() : ScreenButtons.broughtBy(page, thing, menu);
        var functions = page.functions().stream().filter(function -> thing != null && ScreenButtons.canCall(function, thing))
                .map(function -> new ProgramButtonsResponse.Callable(function.name(), function.places())).toList();
        return new ProgramButtonsResponse(program.getCode(), program.getVersion(), its.stream().map(mapper::toButton).toList(), page.places(), page.fields(), functions,
                program.getButtons().groups(), screens.of(program, its).stream()
                        .map(button -> new ProgramButtonsResponse.SetButton(button.code(), button.missing(), button.values(), brought.get(button.values().id()))).toList());
    }

    private List<ProgramControl> its(String program) {
        return controls.findByProgramCodeOrderBySortOrderAscIdAsc(program);
    }

    private Program existing(String code) {
        return programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
    }
}
