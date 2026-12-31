package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.PageDeclaration;
import cargopilot.backend.platform.api.PageDeclarations;
import cargopilot.backend.platform.api.ScreenButton;
import cargopilot.backend.platform.api.ScreenButtons;
import java.util.List;
import org.springframework.stereotype.Component;

/** The buttons of a program as its row has them, together with those of the page that its code opens. */
@Component
public class ButtonsOfPrograms {
    private final PageDeclarations pages;

    ButtonsOfPrograms(PageDeclarations pages) {
        this.pages = pages;
    }

    PageDeclaration pageOf(Program program) {
        return pages.of(program.getShownCode());
    }

    public List<ScreenButton> of(Program program, List<ProgramControl> controls) {
        return ScreenButtons.of(program.getCode(), pageOf(program), controls.stream().map(ButtonsOfPrograms::toControl).toList(), program.getButtons());
    }

    public static MenuControl toControl(ProgramControl control) {
        return new MenuControl(control.getProgramCode(), control.getCode(), control.getName(), control.getNames());
    }
}
