package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlParties;
import org.springframework.stereotype.Component;

/** bl.parties: an empty shipper is the customer, and an empty notify party the consignee. Or both stay as they were typed, or the shipper is the customer whatever was typed. */
@Component
public class BlPartiesStep implements OptStep<DemoBl, DemoBlParties> {
    @Override
    public LogicOption<DemoBlParties> option() {
        return DemoBlLogic.PARTIES;
    }

    @Override
    public void before(DemoBlParties choice, Saving<DemoBl> saving) {
        var bl = saving.record();
        if (choice == DemoBlParties.TYPED) {
            return;
        }
        if (choice == DemoBlParties.SAME || bl.getShipper() == null) {
            bl.setShipper(bl.getCustomer());
        }
        if (choice == DemoBlParties.FILLED && bl.getNotifyParty() == null) {
            bl.setNotifyParty(bl.getConsignee());
        }
    }
}
