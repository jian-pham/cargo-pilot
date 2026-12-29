package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.saving.OptStep;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.trial.application.port.out.DemoOrderStore;
import dev.cargopilot.trial.domain.model.DemoLogic;
import dev.cargopilot.trial.domain.model.DemoNumber;
import dev.cargopilot.trial.domain.model.DemoOrder;
import org.springframework.stereotype.Component;

/** demo.number: the user types the number, or the system gives the next one. */
@Component
class NumberStep implements OptStep<DemoOrder, DemoNumber> {
    private final DemoOrderStore orders;

    NumberStep(DemoOrderStore orders) {
        this.orders = orders;
    }

    @Override
    public LogicOption<DemoNumber> option() {
        return DemoLogic.NUMBER;
    }

    @Override
    public void before(DemoNumber choice, Saving<DemoOrder> saving) {
        if (choice == DemoNumber.GIVEN && saving.added()) {
            saving.record().setNumber("AUTO-%05d".formatted(orders.nextNumber()));
        }
    }

    @Override
    public void check(DemoNumber choice, Saving<DemoOrder> saving) {
        if (saving.record().getNumber() == null) {
            saving.wrong("number", FieldError.MISSING);
        }
    }
}
