package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.platform.api.PageDeclarations;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import dev.cargopilot.platform.domain.model.SettingDeclarations;

/** What the modules declare for the whole application. Asked once, when it starts, and a mistake in it stops the start. */
public interface DeclarationSource {
    SettingDeclarations settings();

    ChoiceListDeclarations choiceLists();

    PageDeclarations pages();
}
