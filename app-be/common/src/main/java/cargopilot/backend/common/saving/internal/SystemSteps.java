package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.SystemStep;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.List;

/** Runs the steps of the whole system. */
public class SystemSteps {
    private final List<SystemStep> all;

    public SystemSteps(List<SystemStep> all) {
        this.all = List.copyOf(all);
    }

    public void check(SaveSteps<?, ?, ?> steps, SavingRecord<?> saving) {
        if (isOfACompany()) {
            all.forEach(step -> step.check(new SystemView(steps.name(), saving)));
        }
    }

    public void after(SaveSteps<?, ?, ?> steps, SavingRecord<?> saving) {
        if (isOfACompany()) {
            all.forEach(step -> step.after(new SystemView(steps.name(), saving)));
        }
    }

    private static boolean isOfACompany() {
        return TenantContext.current() != null;
    }
}
