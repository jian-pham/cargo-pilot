package cargopilot.backend.trial.application.service.demo.action;

import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoState;
import org.springframework.stereotype.Component;

/** Gives the order its number as an invoice. From then on {@link DemoOrderSave} lets nobody change it. */
@Component
public class IssueOrder extends OrderAction {
    private final DemoOrderStore orders;

    IssueOrder(DemoOrderSave steps, DemoOrderStore orders) {
        super("issue", DemoState.ISSUED, steps);
        this.orders = orders;
    }

    @Override
    void fillIn(DemoOrder order) {
        order.setInvoiceNumber("INV-%05d".formatted(orders.nextInvoiceNumber()));
    }
}
