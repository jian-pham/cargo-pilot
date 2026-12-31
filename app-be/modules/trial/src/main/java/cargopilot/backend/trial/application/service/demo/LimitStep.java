package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.saving.OptStep;
import cargopilot.backend.common.saving.Saving;
import cargopilot.backend.trial.domain.model.CreditAction;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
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
