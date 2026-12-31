package cargopilot.backend.platform.application.service.activity;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.history.ActivityResponse;
import cargopilot.backend.common.history.ActivitySearch;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.platform.application.dto.activity.ActivityDetailResponse;
import cargopilot.backend.platform.application.dto.activity.ActivityFilter;
import cargopilot.backend.platform.application.port.in.ActivityService;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ActivityServiceImpl implements ActivityService {
    private final History history;
    private final CompanySettings settings;

    ActivityServiceImpl(History history, CompanySettings settings) {
        this.history = history;
        this.settings = settings;
    }

    @Override
    public PageResult<ActivityResponse> list(ActivityFilter filter, PageQuery asked, ZoneId zone) {
        var query = asked.orSize(() -> settings.pageSize("ADM_LOG_ACT"));
        // Until the next midnight and not 24 hours later: a day has 23 or 25 of them when the clocks change.
        var before = filter.to() == null ? null : filter.to().plusDays(1);
        return history.activities(new ActivitySearch(midnight(filter.from(), zone), midnight(before, zone), filter.loginId(), filter.screen(),
                filter.action(), filter.result()), query);
    }

    @Override
    public ActivityDetailResponse get(long id) {
        var activity = history.activity(id).orElseThrow(() -> Problem.notFound("activity", id));
        return new ActivityDetailResponse(activity, history.changesOf(activity));
    }

    private static Instant midnight(LocalDate day, ZoneId zone) {
        return day == null ? null : day.atStartOfDay(zone).toInstant();
    }
}
