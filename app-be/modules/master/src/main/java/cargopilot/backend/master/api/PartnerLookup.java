package cargopilot.backend.master.api;

import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;

/**
 * Trade partners of the current company, for other modules. It checks no permission: the caller has
 * already decided that its user may do the work that needs the partner.
 */
public interface PartnerLookup {
    Optional<PartnerRef> find(long id);

    /** Active ones whose code or name contains what was typed, by code: what a form of another module offers. */
    PageResult<PartnerRef> choices(PageQuery query);

    /** One call for a whole list. An id that does not exist is absent from the map. */
    Map<Long, PartnerRef> findAll(Collection<Long> ids);
}
