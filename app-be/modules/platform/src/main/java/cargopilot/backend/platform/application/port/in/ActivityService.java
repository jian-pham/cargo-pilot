package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.history.ActivityResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.platform.application.dto.activity.ActivityDetailResponse;
import cargopilot.backend.platform.application.dto.activity.ActivityFilter;
import java.time.ZoneId;

/** What the users of the company did. */
public interface ActivityService {
    /** Newest first. The days of the filter begin at midnight in {@code zone}. */
    PageResult<ActivityResponse> list(ActivityFilter filter, PageQuery query, ZoneId zone);

    ActivityDetailResponse get(long id);
}
