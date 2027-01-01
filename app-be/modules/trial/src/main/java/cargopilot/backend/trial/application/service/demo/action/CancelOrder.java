package cargopilot.backend.trial.application.service.demo.action;

import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.domain.model.DemoState;
import org.springframework.stereotype.Component;

/** The order stays, with the number that it may have as an invoice, and nothing can be done with it. */
@Component
public class CancelOrder extends OrderAction {
    CancelOrder(DemoOrderSave steps) {
        super("cancel", DemoState.CANCELLED, steps);
    }
}
