package cargopilot.backend.common.saving;

import cargopilot.backend.common.tenancy.TenantContext;
import java.util.List;

/** Runs the steps of the whole system. */
class SystemSteps {
    private final List<SystemStep> all;

    SystemSteps(List<SystemStep> all) {
        this.all = List.copyOf(all);
    }

    void check(SaveSteps<?, ?, ?> steps, Saving<?> saving) {
        if (isOfACompany()) {
            all.forEach(step -> step.check(new SystemSaving(steps.name(), saving)));
        }
    }

    void after(SaveSteps<?, ?, ?> steps, Saving<?> saving) {
        if (isOfACompany()) {
            all.forEach(step -> step.after(new SystemSaving(steps.name(), saving)));
        }
    }

    private static boolean isOfACompany() {
        return TenantContext.current() != null;
    }
}
