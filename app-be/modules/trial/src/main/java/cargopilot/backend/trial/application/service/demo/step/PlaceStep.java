package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoPlace;
import org.springframework.stereotype.Component;

/** demo.place: one field stands in the place of another. The one that is not used stays empty. */
@Component
public class PlaceStep implements OptStep<DemoOrder, DemoPlace> {
    @Override
    public LogicOption<DemoPlace> option() {
        return DemoLogic.PLACE;
    }

    @Override
    public void before(DemoPlace choice, Saving<DemoOrder> saving) {
        switch (choice) {
            case CITY -> saving.record().setPort(null);
            case PORT -> saving.record().setCity(null);
        }
    }

    @Override
    public void check(DemoPlace choice, Saving<DemoOrder> saving) {
        if (choice == DemoPlace.PORT && saving.record().getPort() == null) {
            saving.wrong("port", FieldError.MISSING);
        }
    }
}
