package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.saving.OptStep;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.trial.domain.model.DemoLogic;
import dev.cargopilot.trial.domain.model.DemoOrder;
import dev.cargopilot.trial.domain.model.DemoSwitch;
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
