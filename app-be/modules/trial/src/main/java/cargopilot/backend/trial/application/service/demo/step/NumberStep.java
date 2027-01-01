package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoNumber;
import cargopilot.backend.trial.domain.model.DemoOrder;
import org.springframework.stereotype.Component;

/** demo.number: the user types the number, or the system gives the next one. */
@Component
public class NumberStep implements OptStep<DemoOrder, DemoNumber> {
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
