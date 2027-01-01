package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoDelete;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import org.springframework.stereotype.Component;

/** demo.delete: any order can be deleted, or only one without tax. */
@Component
public class DeleteStep implements OptStep<DemoOrder, DemoDelete> {
    @Override
    public LogicOption<DemoDelete> option() {
        return DemoLogic.DELETE;
    }

    @Override
    public void checkDelete(DemoDelete choice, Saving<DemoOrder> saving) {
        if (choice == DemoDelete.UNTAXED && saving.record().getTax().signum() != 0) {
            saving.wrong("tax", "taxedOrder");
        }
    }
}
