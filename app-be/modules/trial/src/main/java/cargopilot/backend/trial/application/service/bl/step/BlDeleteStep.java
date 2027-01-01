package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlDelete;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import org.springframework.stereotype.Component;

/** bl.delete: a bill of lading can be deleted, or never. The screen asks with other words for the choice between them. */
@Component
public class BlDeleteStep implements OptStep<DemoBl, DemoBlDelete> {
    @Override
    public LogicOption<DemoBlDelete> option() {
        return DemoBlLogic.DELETE;
    }

    @Override
    public void checkDelete(DemoBlDelete choice, Saving<DemoBl> saving) {
        if (choice == DemoBlDelete.NEVER) {
            saving.wrong("number", "neverDeleted");
        }
    }
}
