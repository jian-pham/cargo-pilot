package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.service.logic.CreditLimit;
import cargopilot.backend.trial.domain.model.CreditAction;
import cargopilot.backend.trial.domain.model.DemoOrder;
import org.springframework.stereotype.Component;

/** demo.limit: only says which fields of an order {@link CreditLimit} needs. When an order is saved, and again when it is confirmed. */
@Component
public class LimitStep implements OptStep<DemoOrder, CreditAction> {
    private static final String FIELD = "customer";
    private static final String ABOVE_LIMIT = "orderLimit";

    private final CreditLimit credit;

    LimitStep(CreditLimit credit) {
        this.credit = credit;
    }

    @Override
    public LogicOption<CreditAction> option() {
        return credit.optionOfOrders();
    }

    @Override
    public void check(CreditAction choice, Saving<DemoOrder> saving) {
        if (saving.isRefused()) {
            return;
        }
        var order = saving.record();
        var answer = credit.ofOrder(choice, order.getLocalTotal());
        switch (answer.verdict()) {
            case ASK -> saving.warn(FIELD, ABOVE_LIMIT, answer.amount(), answer.limit());
            case REFUSE -> saving.wrong(FIELD, ABOVE_LIMIT, answer.amount(), answer.limit());
            case WITHIN -> { }
        }
    }
}
