package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.saving.OptStep;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.trial.domain.model.DemoLogic;
import dev.cargopilot.trial.domain.model.DemoOrder;
import dev.cargopilot.trial.domain.model.DemoPlace;
import org.springframework.stereotype.Component;

/** demo.place: one field stands in the place of another. The one that is not used stays empty. */
@Component
class PlaceStep implements OptStep<DemoOrder, DemoPlace> {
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
