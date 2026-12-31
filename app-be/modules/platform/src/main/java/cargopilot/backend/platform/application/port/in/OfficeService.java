package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.office.NewOffice;
import cargopilot.backend.platform.application.dto.office.OfficeChange;
import cargopilot.backend.platform.application.dto.office.OfficeDetailResponse;

/** The offices of the current company. None is ever deleted, because records name it. */
public interface OfficeService {
    PageResult<OfficeDetailResponse> list(PageQuery query);

    OfficeDetailResponse get(long id);

    /** What was changed on this office, newest first. */
    PageResult<ChangeResponse> history(long id, PageQuery query);

    OfficeDetailResponse create(NewOffice body, RequestContext caller);

    /** Refused when it would make an office inactive that has active users. */
    OfficeDetailResponse change(long id, OfficeChange body, RequestContext caller);
}
