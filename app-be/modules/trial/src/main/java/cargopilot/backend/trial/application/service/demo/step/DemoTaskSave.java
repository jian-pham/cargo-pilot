package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.trial.application.port.out.DemoTaskStore;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoTask;
import org.springframework.stereotype.Component;

/** Tasks are only made, from an order. */
@Component
class DemoTaskSave implements SaveSteps<DemoOrder, Void, DemoTask> {
    private final DemoTaskStore tasks;

    DemoTaskSave(DemoTaskStore tasks) {
        this.tasks = tasks;
    }

    @Override
    public String name() {
        return "demo task";
    }

    @Override
    public DemoTaskStore repository() {
        return tasks;
    }

    @Override
    public DemoTask create(DemoOrder order) {
        return new DemoTask(order.getId(), order.getNumber());
    }

    @Override
    public void change(DemoTask task, Void nothing) {
        throw new UnsupportedOperationException("a task is never changed");
    }
}
