package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlContainer;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlTotals;
import org.springframework.stereotype.Component;

/** bl.totals: packages, weight and volume are typed, or are the sums of the containers. */
@Component
public class BlTotalsStep implements OptStep<DemoBl, DemoBlTotals> {
    @Override
    public LogicOption<DemoBlTotals> option() {
        return DemoBlLogic.TOTALS;
    }

    @Override
    public void before(DemoBlTotals choice, Saving<DemoBl> saving) {
        var bl = saving.record();
        if (choice == DemoBlTotals.TYPED) {
            return;
        }
        bl.setPackages(bl.getContainers().stream().mapToInt(DemoBlContainer::packages).sum());
        bl.setWeightKg(Amounts.sum(bl.getContainers(), DemoBlContainer::weightKg));
        bl.setVolumeCbm(Amounts.sum(bl.getContainers(), DemoBlContainer::volumeCbm));
    }
}
