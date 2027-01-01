package cargopilot.backend.trial.application.service.logic;

import cargopilot.backend.common.logic.OptionLogic;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.trial.domain.model.BillLogic;
import cargopilot.backend.trial.domain.model.RateDateFrom;
import java.time.LocalDate;

/** Which day's exchange rate counts. The only class that knows the choice of a company about it. */
@OptionLogic
public class RateDate {
    private final CompanyLogic logic;

    RateDate(CompanyLogic logic) {
        this.logic = logic;
    }

    /** For a new bill. A stored one has its own. */
    public RateDateFrom today() {
        return logic.get(BillLogic.RATE_DATE);
    }

    /** Null when that day is missing. The other day never takes its place. */
    public LocalDate of(RateDateFrom from, LocalDate billDate, LocalDate departureDate) {
        return switch (from) {
            case BILL_DATE -> billDate;
            case DEPARTURE_DATE -> departureDate;
        };
    }
}
