package cargopilot.backend.catalog.application.service.role;

import cargopilot.backend.catalog.application.port.out.SoldControlStore;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.service.program.ButtonsOfPrograms;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.ScreenButtons;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Everything that a role can be given: the controls of each program with its buttons, as they are stored now. */
@Component
public class AllowedControls {
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final ButtonsOfPrograms buttons;

    AllowedControls(SoldProgramStore programs, SoldControlStore controls, ButtonsOfPrograms buttons) {
        this.programs = programs;
        this.controls = controls;
        this.buttons = buttons;
    }

    List<MenuControl> all() {
        var byProgram = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        return programs.findAllByOrderByName().stream().flatMap(program -> of(program, byProgram.getOrDefault(program.getCode(), List.of())).stream()).toList();
    }

    public List<MenuControl> of(Program program, List<ProgramControl> its) {
        return ScreenButtons.controls(its.stream().map(ButtonsOfPrograms::toControl).toList(), buttons.of(program, its));
    }
}
