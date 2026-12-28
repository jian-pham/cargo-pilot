package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.choices.Choices;
import dev.cargopilot.platform.config.ChoiceListDeclarations;
import dev.cargopilot.platform.repository.ChoiceRepository;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Apart from the service of the screen: that one saves with Saves, and Saves asks here. */
@Component
class CompanyChoices implements Choices {
    private final ChoiceListDeclarations declared;
    private final ChoiceRepository choices;

    CompanyChoices(ChoiceListDeclarations declared, ChoiceRepository choices) {
        this.declared = declared;
        this.choices = choices;
    }

    @Override
    public Map<String, String> fieldsOf(String program) {
        return declared.fieldsOf(program);
    }

    @Override
    public boolean offers(String list, String code) {
        return choices.findByListCodeAndCodeAndActiveTrue(list, code).isPresent();
    }
}
