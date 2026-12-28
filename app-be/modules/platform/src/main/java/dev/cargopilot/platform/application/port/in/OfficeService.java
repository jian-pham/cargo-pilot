package dev.cargopilot.platform.application.port.in;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.office.NewOffice;
import dev.cargopilot.platform.application.dto.office.OfficeChange;
import dev.cargopilot.platform.application.dto.office.OfficeDetailResponse;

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
