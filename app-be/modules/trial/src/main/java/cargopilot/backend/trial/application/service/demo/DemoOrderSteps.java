package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.application.service.demo.step.LimitStep;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoState;
import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;
import org.springframework.stereotype.Component;

/** Everything that the gate can do with an order. What is new is added here, and the service only gets the method that calls it. */
@Component
class DemoOrderSteps {
    private final DemoOrderSave save;
    private final RecordAction<DemoOrder> confirm;
    private final RecordAction<DemoOrder> issue;
    private final RecordAction<DemoOrder> cancel;
    private final DemoChoices choices;

    DemoOrderSteps(DemoOrderSave save, DemoChoices choices, LimitStep limit, DemoOrderStore orders) {
        this.save = save;
        this.choices = choices;
        // The limit is looked at again: the company may have chosen another one since the order was saved.
        this.confirm = RecordAction.of("confirm", save, to(DemoState.CONFIRMED, order -> {}), limit);
        this.issue = RecordAction.of("issue", save, to(DemoState.ISSUED, order -> order.setInvoiceNumber("INV-%05d".formatted(orders.nextInvoiceNumber()))));
        this.cancel = RecordAction.of("cancel", save, to(DemoState.CANCELLED, order -> {}));
    }

    /**
     * Takes an order to its next state, when the state that it has allows that.
     *
     * @param fillIn what else is set. The order still has its old state: a query in between must not write a half changed one
     */
    private static Consumer<Saving<DemoOrder>> to(DemoState next, Consumer<DemoOrder> fillIn) {
        return saving -> {
            var order = saving.record();
            if (!order.getState().canBecome(next)) {
                throw Problem.field(DemoOrderSave.STATE, DemoOrderSave.WRONG_STATE);
            }
            fillIn.accept(order);
            order.setState(next);
        };
    }

    /** Create, update, delete, and the whole table. */
    DemoOrderSave save() {
        return save;
    }

    RecordAction<DemoOrder> confirm() {
        return confirm;
    }

    /** The order gets its number as an invoice. From then on {@link DemoOrderSave} lets nobody change it. */
    RecordAction<DemoOrder> issue() {
        return issue;
    }

    /** The order stays, with the number that it may have as an invoice, and nothing can be done with it. */
    RecordAction<DemoOrder> cancel() {
        return cancel;
    }

    /** The options that can be tried on the screens of the demo. */
    List<LogicOptionView> optionsToTry(Locale locale) {
        return choices.toTry(DemoLogic.ALL, locale);
    }
}
