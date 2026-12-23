package dev.cargopilot.platform.service;

import dev.cargopilot.common.history.ActivityResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.platform.dto.ActivityDetailResponse;
import dev.cargopilot.platform.dto.ActivityFilter;
import java.time.ZoneId;

/** What the users of the company did. */
public interface ActivityService {
    /** Newest first. The days of the filter begin at midnight in {@code zone}. */
    PageResult<ActivityResponse> list(ActivityFilter filter, PageQuery query, ZoneId zone);

    ActivityDetailResponse get(long id);
}
