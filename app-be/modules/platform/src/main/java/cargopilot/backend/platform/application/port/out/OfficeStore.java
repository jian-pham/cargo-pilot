package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.Office;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface OfficeStore extends RecordStore<Office, Long> {
    Optional<Office> findByCode(String code);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    Page<Office> search(String pattern, Pageable page);
}
