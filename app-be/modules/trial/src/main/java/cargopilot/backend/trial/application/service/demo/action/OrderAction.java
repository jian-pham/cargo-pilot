package cargopilot.backend.trial.application.service.demo.action;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoState;

/** Takes an order to its next state, when the state that it has allows that (ADR 0039, point 9). */
public abstract class OrderAction implements RecordAction<DemoOrder> {
    private final String name;
    private final DemoState next;
    private final DemoOrderSave steps;

    OrderAction(String name, DemoState next, DemoOrderSave steps) {
        this.name = name;
        this.next = next;
        this.steps = steps;
    }

    @Override
    public String name() {
        return name;
    }

    @Override
    public DemoOrderSave steps() {
        return steps;
    }

    /** Not final: a proxy that logs the call stands before each component, and has none of the fields. */
    @Override
    public void change(Saving<DemoOrder> saving) {
        var order = saving.record();
        if (!order.getState().canBecome(next)) {
            throw Problem.field(DemoOrderSave.STATE, DemoOrderSave.WRONG_STATE);
        }
        fillIn(order);
        order.setState(next);
    }

    /** What else the action sets. The order still has its old state. */
    void fillIn(DemoOrder order) {}
}
