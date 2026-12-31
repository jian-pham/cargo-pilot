package cargopilot.backend.master.api;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

/** Locations of the current company, for other modules. It checks no permission, as {@link PartnerLookup}. */
public interface LocationLookup {
    Optional<LocationRef> find(long id);

    /** One call for a whole list. An id that does not exist is absent from the map. */
    Map<Long, LocationRef> findAll(Collection<Long> ids);
}
