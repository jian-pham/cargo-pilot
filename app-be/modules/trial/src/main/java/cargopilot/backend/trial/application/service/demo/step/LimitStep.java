package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.service.logic.CreditLimit;
import cargopilot.backend.trial.domain.model.CreditAction;
import cargopilot.backend.trial.domain.model.DemoOrder;
import java.util.List;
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

    /** Without a currency or a rate there is no total. Their checks refuse that, and this one then says nothing. */
    @Override
    public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
        return List.of(CurrencyStep.class, TaxStep.class);
    }

    /** The limit may be newer than the order. Correcting an old one, or its total down, must always work. A new order and an action are always looked at. */
    private static boolean isRaised(Saving<DemoOrder> saving) {
        var stored = saving.stored(StoredOrder.class);
        return stored == null || saving.record().getLocalTotal().compareTo(stored.localTotal()) > 0;
    }

    @Override
    public void check(CreditAction choice, Saving<DemoOrder> saving) {
        if (saving.isRefused() || !isRaised(saving)) {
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
