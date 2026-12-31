package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.platform.api.PageDeclarations;
import cargopilot.backend.platform.domain.model.ChoiceListDeclarations;
import cargopilot.backend.platform.domain.model.SettingDeclarations;

/** What the modules declare for the whole application. Asked once, when it starts, and a mistake in it stops the start. */
public interface DeclarationSource {
    SettingDeclarations settings();

    ChoiceListDeclarations choiceLists();

    PageDeclarations pages();
}
