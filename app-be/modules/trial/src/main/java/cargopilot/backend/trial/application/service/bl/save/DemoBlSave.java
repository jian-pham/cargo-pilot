package cargopilot.backend.trial.application.service.bl.save;

import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.mapper.DemoBlMapper;
import cargopilot.backend.trial.application.port.out.DemoBlStore;
import cargopilot.backend.trial.application.service.bl.step.BlCustomsStep;
import cargopilot.backend.trial.application.service.bl.step.BlDatesStep;
import cargopilot.backend.trial.application.service.bl.step.BlDeleteStep;
import cargopilot.backend.trial.application.service.bl.step.BlKindStep;
import cargopilot.backend.trial.application.service.bl.step.BlNumberStep;
import cargopilot.backend.trial.application.service.bl.step.BlPackagesStep;
import cargopilot.backend.trial.application.service.bl.step.BlPartiesStep;
import cargopilot.backend.trial.application.service.bl.step.BlTaxStep;
import cargopilot.backend.trial.application.service.bl.step.BlTotalsStep;
import cargopilot.backend.trial.application.service.bl.step.StoredBl;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import java.util.List;
import org.springframework.stereotype.Component;

/** Saves a bill of lading with its containers and charges. What companies do differently is all in {@link #options}. */
@Component
public class DemoBlSave implements SaveSteps<DemoBlRequest, DemoBlRequest, DemoBl> {
    private final DemoBlStore bls;
    private final DemoBlMapper mapper;
    private final DemoChoices choices;
    private final List<OptStep<DemoBl, ?>> options;

    DemoBlSave(DemoBlStore bls, DemoBlMapper mapper, DemoChoices choices, BlNumberStep number, BlPartiesStep parties, BlCustomsStep customs, BlDatesStep dates, BlTotalsStep totals,
            BlPackagesStep packages, BlTaxStep tax, BlKindStep kind, BlDeleteStep delete) {
        this.bls = bls;
        this.mapper = mapper;
        this.choices = choices;
        this.options = List.of(number, parties, customs, dates, totals, packages, tax, kind, delete);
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
    public void check(Saving<DemoBl> saving) {
        var bl = saving.record();
        if (bl.getDeparture() != null && bl.getArrival() != null && bl.getArrival().isBefore(bl.getDeparture())) {
            saving.wrong("arrival", "beforeDeparture");
        }
    }

    @Override
    public List<OptStep<DemoBl, ?>> options() {
        return options;
    }
}
