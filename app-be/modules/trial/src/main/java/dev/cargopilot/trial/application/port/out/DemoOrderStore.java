package dev.cargopilot.trial.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.trial.domain.model.DemoOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface DemoOrderStore extends RecordStore<DemoOrder, Long> {
    /** {@code pattern} comes from PageQuery.like(). */
    Page<DemoOrder> search(String pattern, Pageable page);

    /** Another one each time. A save that is refused leaves a gap. */
    long nextNumber();
}
