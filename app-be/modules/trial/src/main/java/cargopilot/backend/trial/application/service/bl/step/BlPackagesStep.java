package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** bl.most-packages: the most packages that one bill of lading may have, typed or added up. */
@Component
public class BlPackagesStep implements OptStep<DemoBl, BigDecimal> {
    @Override
    public LogicOption<BigDecimal> option() {
        return DemoBlLogic.MOST_PACKAGES;
    }

    @Override
    public void check(BigDecimal most, Saving<DemoBl> saving) {
        var packages = saving.record().getPackages();
        if (packages != null && BigDecimal.valueOf(packages).compareTo(most) > 0) {
            saving.wrong("packages", "Max", most);
        }
    }
}
