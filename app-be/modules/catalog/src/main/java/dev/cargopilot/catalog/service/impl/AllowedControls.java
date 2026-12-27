package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.ButtonsOfPrograms;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.repository.SoldControlRepository;
import dev.cargopilot.catalog.repository.SoldProgramRepository;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.ScreenButtons;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Everything that a role can be given: the controls of each program with its buttons, as they are stored now. */
@Component
class AllowedControls {
    private final SoldProgramRepository programs;
    private final SoldControlRepository controls;
    private final ButtonsOfPrograms buttons;

    AllowedControls(SoldProgramRepository programs, SoldControlRepository controls, ButtonsOfPrograms buttons) {
        this.programs = programs;
        this.controls = controls;
        this.buttons = buttons;
    }

    List<MenuControl> all() {
        var byProgram = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        return programs.findAllByOrderByName().stream().flatMap(program -> of(program, byProgram.getOrDefault(program.getCode(), List.of())).stream()).toList();
    }

    List<MenuControl> of(Program program, List<ProgramControl> its) {
        return ScreenButtons.controls(its.stream().map(ButtonsOfPrograms::toControl).toList(), buttons.of(program, its));
    }
}
