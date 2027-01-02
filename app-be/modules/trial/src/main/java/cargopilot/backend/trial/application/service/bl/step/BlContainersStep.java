package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlChargeCode;
import cargopilot.backend.trial.domain.model.DemoBlContainersCharged;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlSide;
import cargopilot.backend.trial.domain.model.DemoBlTable;
import cargopilot.backend.trial.domain.model.DemoBlUnit;
import java.math.BigDecimal;
import java.util.HashMap;
import org.springframework.stereotype.Component;

/** bl.containers-charged: lines by container may charge more containers than the bill has, or that asks or is refused. */
@Component
public class BlContainersStep implements OptStep<DemoBl, DemoBlContainersCharged> {
    private static final String MORE_CONTAINERS = "moreContainers";

    /** Lines with the same of these share the containers of their type. */
    private record Charged(DemoBlChargeCode code, DemoBlSide side, String containerType) {}

    @Override
    public LogicOption<DemoBlContainersCharged> option() {
        return DemoBlLogic.CONTAINERS_CHARGED;
    }

    @Override
    public void check(DemoBlContainersCharged choice, Saving<DemoBl> saving) {
        if (choice != DemoBlContainersCharged.FREE) {
            for (var table : DemoBlTable.values()) {
                look(choice, saving, table);
            }
        }
    }

    /** Said at the line that is too many, and not at those above it. */
    private static void look(DemoBlContainersCharged choice, Saving<DemoBl> saving, DemoBlTable table) {
        var lines = saving.record().freight(table);
        var charged = new HashMap<Charged, BigDecimal>();
        for (int at = 0; at < lines.size(); at++) {
            var line = lines.get(at);
            // Without a type it is refused for every company.
            if (line.unit() != DemoBlUnit.CONTAINER || line.containerType() == null) {
                continue;
            }
            var total = charged.merge(new Charged(line.code(), line.side(), line.containerType()), line.quantity(), BigDecimal::add);
            long there = saving.record().getContainers().stream().filter(container -> line.containerType().equals(container.type())).count();
            if (line.quantity().signum() == 0 || total.compareTo(BigDecimal.valueOf(there)) <= 0) {
                continue;
            }
            if (choice == DemoBlContainersCharged.WARN) {
                saving.warn(table.cell(at, "quantity"), MORE_CONTAINERS, table.ordinal(), at + 1, there, line.containerType(), line.name());
            } else {
                saving.wrong(table.cell(at, "quantity"), MORE_CONTAINERS, table.ordinal(), at + 1, there, line.containerType(), line.name());
            }
        }
    }
}
