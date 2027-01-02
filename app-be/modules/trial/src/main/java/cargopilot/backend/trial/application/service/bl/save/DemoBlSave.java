package cargopilot.backend.trial.application.service.bl.save;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.mapper.DemoBlMapper;
import cargopilot.backend.trial.application.port.out.DemoBlStore;
import cargopilot.backend.trial.application.service.bl.step.BlContainersStep;
import cargopilot.backend.trial.application.service.bl.step.BlCurrenciesStep;
import cargopilot.backend.trial.application.service.bl.step.BlCustomsStep;
import cargopilot.backend.trial.application.service.bl.step.BlDatesStep;
import cargopilot.backend.trial.application.service.bl.step.BlDeleteStep;
import cargopilot.backend.trial.application.service.bl.step.BlKindStep;
import cargopilot.backend.trial.application.service.bl.step.BlNumberStep;
import cargopilot.backend.trial.application.service.bl.step.BlPackagesStep;
import cargopilot.backend.trial.application.service.bl.step.BlPartiesStep;
import cargopilot.backend.trial.application.service.bl.step.BlTaxStep;
import cargopilot.backend.trial.application.service.bl.step.BlTotalsStep;
import cargopilot.backend.trial.application.service.bl.step.BlZeroLinesStep;
import cargopilot.backend.trial.application.service.bl.step.StoredBl;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlFreight;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlTable;
import cargopilot.backend.trial.domain.model.DemoBlUnit;
import java.util.List;
import org.springframework.stereotype.Component;

/** Saves a bill of lading with its containers and freight. What companies do differently is all in {@link #options}. */
@Component
public class DemoBlSave implements SaveSteps<DemoBlRequest, DemoBlRequest, DemoBl> {
    private final DemoBlStore bls;
    private final DemoBlMapper mapper;
    private final DemoChoices choices;
    private final List<OptStep<DemoBl, ?>> options;

    DemoBlSave(DemoBlStore bls, DemoBlMapper mapper, DemoChoices choices, BlNumberStep number, BlPartiesStep parties, BlCustomsStep customs, BlDatesStep dates, BlTotalsStep totals,
            BlPackagesStep packages, BlCurrenciesStep currencies, BlTaxStep tax, BlContainersStep containers, BlZeroLinesStep zeroLines, BlKindStep kind, BlDeleteStep delete) {
        this.bls = bls;
        this.mapper = mapper;
        this.choices = choices;
        // The amount of each line, and then the sums.
        this.options = List.of(number, parties, customs, dates, totals, packages, currencies, tax, containers, zeroLines, kind, delete);
    }

    @Override
    public String name() {
        return "demo bill of lading";
    }

    @Override
    public DemoBlStore repository() {
        return bls;
    }

    @Override
    public Object remember(DemoBl bl) {
        return StoredBl.of(bl);
    }

    @Override
    public DemoBl create(DemoBlRequest body) {
        var bl = new DemoBl(choices.of(DemoBlLogic.ALL, body.tried()));
        mapper.update(bl, body);
        return bl;
    }

    @Override
    public void change(DemoBl bl, DemoBlRequest body) {
        mapper.update(bl, body);
    }

    @Override
    public void calculate(Saving<DemoBl> saving) {
        saving.record().tidyFreight();
    }

    @Override
    public void check(Saving<DemoBl> saving) {
        var bl = saving.record();
        if (bl.getDeparture() != null && bl.getArrival() != null && bl.getArrival().isBefore(bl.getDeparture())) {
            saving.wrong("arrival", "beforeDeparture");
        }
        for (var table : DemoBlTable.values()) {
            var lines = bl.freight(table);
            for (int at = 0; at < lines.size(); at++) {
                check(saving, table, at, lines.get(at));
            }
        }
    }

    private static void check(Saving<DemoBl> saving, DemoBlTable table, int at, DemoBlFreight line) {
        if (!line.code().tables().contains(table)) {
            saving.wrong(table.cell(at, "code"), "notForTable");
        }
        if (line.unit().isWhole() && line.quantity().scale() > 0) {
            saving.wrong(table.cell(at, "quantity"), "notWhole");
        }
        if (line.unit() == DemoBlUnit.CONTAINER && line.containerType() == null) {
            saving.wrong(table.cell(at, "containerType"), FieldError.MISSING);
        } else if (line.unit() != DemoBlUnit.CONTAINER && line.containerType() != null) {
            saving.wrong(table.cell(at, "containerType"), FieldError.INVALID);
        }
    }

    @Override
    public List<OptStep<DemoBl, ?>> options() {
        return options;
    }

    /** Its screen has no form without them. */
    @Override
    public boolean needsSeenChoices() {
        return true;
    }
}
