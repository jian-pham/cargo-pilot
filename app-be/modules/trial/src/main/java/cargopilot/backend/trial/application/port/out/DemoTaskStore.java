package cargopilot.backend.trial.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.trial.domain.model.DemoTask;
import java.util.Collection;
import java.util.List;

public interface DemoTaskStore extends RecordStore<DemoTask, Long> {
    List<DemoTask> findByOrderIdIn(Collection<Long> orders);
}
