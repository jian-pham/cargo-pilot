package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.OptStep;
import cargopilot.backend.common.saving.Saves;
import cargopilot.backend.common.saving.Saving;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoSwitch;
import org.springframework.stereotype.Component;

/** demo.notify: a new order makes a task for the accountant, a second record in the same transaction. */
@Component
class NotifyStep implements OptStep<DemoOrder, DemoSwitch> {
    private final Saves saves;
    private final DemoTaskSave steps;

    NotifyStep(Saves saves, DemoTaskSave steps) {
        this.saves = saves;
        this.steps = steps;
    }

    @Override
    public LogicOption<DemoSwitch> option() {
        return DemoLogic.NOTIFY;
    }

    @Override
    public void after(DemoSwitch choice, Saving<DemoOrder> saving) {
        if (choice == DemoSwitch.ON && saving.added()) {
            saves.create(steps, saving.record());
        }
    }
}
