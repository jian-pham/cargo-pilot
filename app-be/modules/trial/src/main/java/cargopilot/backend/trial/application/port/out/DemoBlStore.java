package cargopilot.backend.trial.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.trial.domain.model.DemoBl;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface DemoBlStore extends RecordStore<DemoBl, Long> {
    /** {@code pattern} comes from PageQuery.like(). */
    Page<DemoBl> search(String pattern, Pageable page);

    /** Another one each time. A save that is refused leaves a gap. */
    long nextNumber();
}
