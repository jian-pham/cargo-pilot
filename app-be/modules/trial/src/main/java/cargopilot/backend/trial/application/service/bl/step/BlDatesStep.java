package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlDates;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Component;

/** bl.dates: a day of the voyage that is far from today is often a wrong year. How far is a number of the company, bl.days. */
@Component
public class BlDatesStep implements OptStep<DemoBl, DemoBlDates> {
    private static final String FAR_DAY = "farDay";

    private final CompanyLogic logic;

    BlDatesStep(CompanyLogic logic) {
        this.logic = logic;
    }

    @Override
    public LogicOption<DemoBlDates> option() {
        return DemoBlLogic.DATES;
    }

    @Override
    public void check(DemoBlDates choice, Saving<DemoBl> saving) {
        if (choice == DemoBlDates.FREE) {
            return;
        }
        int days = logic.get(DemoBlLogic.DAYS).intValue();
        var bl = saving.record();
        var stored = saving.stored(StoredBl.class);
        look(choice, saving, "departure", bl.getDeparture(), stored == null ? null : stored.departure(), days);
        look(choice, saving, "arrival", bl.getArrival(), stored == null ? null : stored.arrival(), days);
    }

    /** A day that stays as it was is old by now, and that is no mistake. */
    private static void look(DemoBlDates choice, Saving<DemoBl> saving, String field, LocalDate day, LocalDate stored, int days) {
        if (day == null || day.equals(stored) || Math.abs(ChronoUnit.DAYS.between(LocalDate.now(ZoneOffset.UTC), day)) <= days) {
            return;
        }
        if (choice == DemoBlDates.WARN) {
            saving.warn(field, FAR_DAY, days);
        } else {
            saving.wrong(field, FAR_DAY, days);
        }
    }
}
