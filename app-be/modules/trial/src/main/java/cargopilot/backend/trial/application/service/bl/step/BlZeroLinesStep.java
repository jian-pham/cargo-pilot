package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlTable;
import cargopilot.backend.trial.domain.model.DemoBlZeroLines;
import org.springframework.stereotype.Component;

/** bl.zero-lines: a line of the freight that comes to nothing is saved, or asks first. */
@Component
public class BlZeroLinesStep implements OptStep<DemoBl, DemoBlZeroLines> {
    @Override
    public LogicOption<DemoBlZeroLines> option() {
        return DemoBlLogic.ZERO_LINES;
    }

    @Override
    public void check(DemoBlZeroLines choice, Saving<DemoBl> saving) {
        if (choice == DemoBlZeroLines.FREE) {
            return;
        }
        for (var table : DemoBlTable.values()) {
            var lines = saving.record().freight(table);
            for (int at = 0; at < lines.size(); at++) {
                // The converted one, because that is what the sums add up. One that has none yet is refused for that.
                var amount = lines.get(at).localAmount();
                if (amount != null && amount.signum() == 0) {
                    // With its place, for the question before it is saved, which shows no cell.
                    saving.warn(table.cell(at, "rate"), "zeroLine", table.ordinal(), at + 1, lines.get(at).name());
                }
            }
        }
    }
}
