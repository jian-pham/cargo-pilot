package dev.cargopilot.trial.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.trial.domain.model.DemoTask;
import java.util.Collection;
import java.util.List;

public interface DemoTaskStore extends RecordStore<DemoTask, Long> {
    List<DemoTask> findByOrderIdIn(Collection<Long> orders);
}
