package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.trial.application.port.out.DemoTaskStore;
import dev.cargopilot.trial.domain.model.DemoOrder;
import dev.cargopilot.trial.domain.model.DemoTask;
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
