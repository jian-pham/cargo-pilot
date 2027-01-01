package cargopilot.backend.trial.domain.model;

import java.math.BigDecimal;

/** One container. Stored inside the bill of lading. */
public record DemoBlContainer(String number, String type, String seal, Integer packages, BigDecimal weightKg, BigDecimal volumeCbm) {
    /** Otherwise 10 typed as 10.00 would be a change, with a line in the history. */
    public DemoBlContainer {
        weightKg = Amounts.plain(weightKg);
        volumeCbm = Amounts.plain(volumeCbm);
    }
}
