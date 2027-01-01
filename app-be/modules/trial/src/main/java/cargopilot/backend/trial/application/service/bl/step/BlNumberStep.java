package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.port.out.DemoBlStore;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoNumber;
import org.springframework.stereotype.Component;

/** bl.number: the user types the number, or the system gives the next one. */
@Component
public class BlNumberStep implements OptStep<DemoBl, DemoNumber> {
    private final DemoBlStore bls;

    BlNumberStep(DemoBlStore bls) {
        this.bls = bls;
    }

    @Override
    public LogicOption<DemoNumber> option() {
        return DemoBlLogic.NUMBER;
    }

    @Override
    public void before(DemoNumber choice, Saving<DemoBl> saving) {
        if (choice == DemoNumber.GIVEN && saving.added()) {
            saving.record().setNumber("HBL-%05d".formatted(bls.nextNumber()));
        }
    }

    @Override
    public void check(DemoNumber choice, Saving<DemoBl> saving) {
        if (saving.record().getNumber() == null) {
            saving.wrong("number", FieldError.MISSING);
        }
    }
}
