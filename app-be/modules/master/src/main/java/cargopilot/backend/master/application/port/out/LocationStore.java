package cargopilot.backend.master.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.master.domain.model.Location;
import java.util.Collection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface LocationStore extends RecordStore<Location, Long> {
    /**
     * {@code pattern} comes from PageQuery.like(), which escapes with a backslash.
     *
     * @param countries found by their name, which the database does not know
     * @param kind the name of a LocationKind, or empty for all
     * @param active the states that are wanted
     */
    Page<Location> search(String pattern, Collection<String> countries, String kind, Collection<Boolean> active, Pageable page);
}
