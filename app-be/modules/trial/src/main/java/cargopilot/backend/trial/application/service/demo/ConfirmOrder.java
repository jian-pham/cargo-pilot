package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.saving.OptStep;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoState;
import java.util.List;
import org.springframework.stereotype.Component;

/** The limit is looked at again: the company may have chosen another one since the order was saved. */
@Component
class ConfirmOrder extends OrderAction {
    private final List<OptStep<DemoOrder, ?>> options;

    ConfirmOrder(DemoOrderSave steps, LimitStep limit) {
        super("confirm", DemoState.CONFIRMED, steps);
        this.options = List.of(limit);
    }

    @Override
    public List<OptStep<DemoOrder, ?>> options() {
        return options;
    }
}
