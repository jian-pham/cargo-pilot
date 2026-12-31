package cargopilot.backend.master.application.port.in;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.master.application.dto.LocationChange;
import cargopilot.backend.master.application.dto.LocationFilter;
import cargopilot.backend.master.application.dto.LocationResponse;
import cargopilot.backend.master.application.dto.NewLocation;

/** Seaports, airports and inland places of a company. None is ever deleted, because records name them. */
public interface LocationService {
    /** The name of a country is found in the language of the caller, and in English. */
    PageResult<LocationResponse> list(PageQuery query, LocationFilter filter, RequestContext caller);

    LocationResponse get(long id);

    PageResult<ChangeResponse> history(long id, PageQuery query);

    LocationResponse create(NewLocation body);

    LocationResponse update(long id, LocationChange body);
}
