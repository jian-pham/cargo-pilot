package cargopilot.backend.platform.application.service.choice;

import cargopilot.backend.common.choices.Choices;
import cargopilot.backend.platform.application.port.out.ChoiceStore;
import cargopilot.backend.platform.domain.model.ChoiceListDeclarations;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Apart from the service of the screen: that one saves with RecordGate, and RecordGate asks here. */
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
