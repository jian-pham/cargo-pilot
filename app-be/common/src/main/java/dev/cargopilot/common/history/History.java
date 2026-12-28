package dev.cargopilot.common.history;

import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.persistence.BaseEntity;
import java.util.List;
import java.util.Optional;

/**
 * Reads the history of the current company, newest first, on the clock of the reader. It checks no permission: a module shows
 * the changes of its own records to whoever may open them.
 */
public interface History {
    PageResult<ChangeResponse> changesOf(Class<? extends BaseEntity> type, long id, PageQuery query);

    PageResult<ActivityResponse> activities(ActivitySearch search, PageQuery query);

    Optional<ActivityResponse> activity(long id);

    /** What the action changed. */
    List<ChangeResponse> changesOf(ActivityResponse activity);
}
