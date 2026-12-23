package dev.cargopilot.master.api;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

/**
 * Trade partners of the current company, for other modules. It checks no permission: the caller has
 * already decided that its user may do the work that needs the partner.
 */
public interface PartnerLookup {
    Optional<PartnerRef> find(long id);

    /** One call for a whole list. An id that does not exist is absent from the map. */
    Map<Long, PartnerRef> findAll(Collection<Long> ids);
}
