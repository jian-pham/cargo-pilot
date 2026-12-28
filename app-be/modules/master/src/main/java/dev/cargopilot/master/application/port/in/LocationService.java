package dev.cargopilot.master.application.port.in;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.master.application.dto.LocationChange;
import dev.cargopilot.master.application.dto.LocationFilter;
import dev.cargopilot.master.application.dto.LocationResponse;
import dev.cargopilot.master.application.dto.NewLocation;

/** Seaports, airports and inland places of a company. None is ever deleted, because records name them. */
public interface LocationService {
    /** The name of a country is found in the language of the caller, and in English. */
    PageResult<LocationResponse> list(PageQuery query, LocationFilter filter, RequestContext caller);

    LocationResponse get(long id);

    PageResult<ChangeResponse> history(long id, PageQuery query);

    LocationResponse create(NewLocation body);

    LocationResponse update(long id, LocationChange body);
}
