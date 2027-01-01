package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlKind;
import java.time.LocalDate;

/** What the steps must know of a bill of lading as it was before this save. There is none for a new one. */
public record StoredBl(LocalDate departure, LocalDate arrival, DemoBlKind kind) {
    public static StoredBl of(DemoBl bl) {
        return new StoredBl(bl.getDeparture(), bl.getArrival(), bl.getKind());
    }
}
