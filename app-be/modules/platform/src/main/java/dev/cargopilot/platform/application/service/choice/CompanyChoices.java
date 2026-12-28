package dev.cargopilot.platform.application.service.choice;

import dev.cargopilot.common.choices.Choices;
import dev.cargopilot.platform.application.port.out.ChoiceStore;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Apart from the service of the screen: that one saves with Saves, and Saves asks here. */
@Component
class CompanyChoices implements Choices {
    private final ChoiceListDeclarations declared;
    private final ChoiceStore choices;

    CompanyChoices(ChoiceListDeclarations declared, ChoiceStore choices) {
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
