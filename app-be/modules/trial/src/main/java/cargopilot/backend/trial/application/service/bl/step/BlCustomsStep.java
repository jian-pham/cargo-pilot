package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlCustoms;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import org.springframework.stereotype.Component;

/** bl.customs: what customs ask for must be filled in, or may come later. */
@Component
public class BlCustomsStep implements OptStep<DemoBl, DemoBlCustoms> {
    @Override
    public LogicOption<DemoBlCustoms> option() {
        return DemoBlLogic.CUSTOMS;
    }

    @Override
    public void check(DemoBlCustoms choice, Saving<DemoBl> saving) {
        if (choice == DemoBlCustoms.FREE) {
            return;
        }
        var bl = saving.record();
        require(saving, "consignee", bl.getConsignee());
        require(saving, "discharge", bl.getDischarge());
        require(saving, "commodity", bl.getCommodity());
    }

    private static void require(Saving<DemoBl> saving, String field, String value) {
        if (value == null) {
            saving.wrong(field, FieldError.MISSING);
        }
    }
}
