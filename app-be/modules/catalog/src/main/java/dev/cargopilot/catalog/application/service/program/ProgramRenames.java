package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.application.port.out.SoldControlStore;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.StartingRoleStore;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.platform.api.AddedProgram;
import dev.cargopilot.platform.api.ButtonSettings;
import org.springframework.stereotype.Component;

/** Gives an added program another code, with everything that knows it by its code. */
@Component
class ProgramRenames {
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final StartingRoleStore roles;
    private final StandardPlaces places;

    ProgramRenames(SoldProgramStore programs, SoldControlStore controls, StartingRoleStore roles, StandardPlaces places) {
        this.programs = programs;
        this.controls = controls;
        this.roles = roles;
        this.places = places;
    }

    /** With its buttons, what starting roles have of it, and its place in the standard menu. */
    void rename(Program program, String code) {
        String had = program.getCode();
        var its = controls.findByProgramCodeOrderBySortOrderAscIdAsc(had);
        boolean moves = !AddedProgram.groupOf(code).equals(AddedProgram.groupOf(had));
        program.rename(code, moves ? places.endOf(code) : program.getSortOrder());
        // Before the buttons: their key follows that of the program.
        programs.flush();
        its.forEach(control -> control.setProgramCode(code));
        roles.findAll().forEach(role -> role.renameProgram(had, code));
        // Buttons that open it.
        programs.findAllByOrderByName().forEach(other -> other.setButtons(new ButtonSettings(other.getButtons().groups(),
                other.getButtons().buttons().stream().map(button -> had.equals(button.target()) ? button.withTarget(code) : button).toList())));
        places.forget(code);
        places.move(had, code, moves);
    }
}
