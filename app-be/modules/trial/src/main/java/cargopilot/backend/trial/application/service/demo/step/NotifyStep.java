package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoSwitch;
import org.springframework.stereotype.Component;

/** demo.notify: a new order makes a task for the accountant, a second record in the same transaction. */
@Component
public class NotifyStep implements OptStep<DemoOrder, DemoSwitch> {
    private final RecordGate gate;
    private final DemoTaskSave steps;

    NotifyStep(RecordGate gate, DemoTaskSave steps) {
        this.gate = gate;
        this.steps = steps;
    }

    @Override
    public LogicOption<DemoSwitch> option() {
        return DemoLogic.NOTIFY;
    }

    @Override
    public void after(DemoSwitch choice, Saving<DemoOrder> saving) {
        if (choice == DemoSwitch.ON && saving.added()) {
            gate.create(steps, saving.record());
        }
    }
}
