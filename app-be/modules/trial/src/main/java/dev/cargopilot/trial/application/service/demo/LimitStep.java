package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.logic.port.CompanyLogic;
import dev.cargopilot.common.saving.OptStep;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.trial.domain.model.CreditAction;
import dev.cargopilot.trial.domain.model.DemoLogic;
import dev.cargopilot.trial.domain.model.DemoOrder;
import org.springframework.stereotype.Component;

/** demo.limit: an order above the limit of the company passes, asks first, or is refused. */
@Component
class LimitStep implements OptStep<DemoOrder, CreditAction> {
    private static final String ABOVE_LIMIT = "orderLimit";

    private final CompanyLogic logic;

    LimitStep(CompanyLogic logic) {
        this.logic = logic;
    }

    @Override
    public LogicOption<CreditAction> option() {
        return DemoLogic.LIMIT;
    }

    @Override
    public void check(CreditAction choice, Saving<DemoOrder> saving) {
        if (choice == CreditAction.OFF || saving.isRefused()) {
            return;
        }
        var limit = logic.get(DemoLogic.LIMIT_AMOUNT);
        var total = saving.record().getLocalTotal();
        if (total.compareTo(limit) <= 0) {
            return;
        }
        if (choice == CreditAction.WARN) {
            saving.warn("customer", ABOVE_LIMIT, total, limit);
        } else {
            saving.wrong("customer", ABOVE_LIMIT, total, limit);
        }
    }
}
