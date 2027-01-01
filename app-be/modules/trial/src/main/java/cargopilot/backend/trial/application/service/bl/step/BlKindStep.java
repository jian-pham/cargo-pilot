package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlKind;
import cargopilot.backend.trial.domain.model.DemoBlKinds;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import org.springframework.stereotype.Component;

/** bl.kind: the company hands over originals, or has given them up. One that was saved as an original stays one. */
@Component
public class BlKindStep implements OptStep<DemoBl, DemoBlKinds> {
    @Override
    public LogicOption<DemoBlKinds> option() {
        return DemoBlLogic.KINDS;
    }

    @Override
    public void check(DemoBlKinds choice, Saving<DemoBl> saving) {
        var stored = saving.stored(StoredBl.class);
        boolean was = stored != null && stored.kind() == DemoBlKind.ORIGINAL;
        if (choice == DemoBlKinds.NO_ORIGINAL && saving.record().getKind() == DemoBlKind.ORIGINAL && !was) {
            saving.wrong("kind", "notOffered");
        }
    }
}
