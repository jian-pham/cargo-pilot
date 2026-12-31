package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.Role;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface RoleStore extends RecordStore<Role, Long> {
    List<Role> findByCodeIn(Collection<String> codes);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    Page<Role> search(String pattern, Pageable page);

    Optional<Role> findForUpdate(String code);
}
