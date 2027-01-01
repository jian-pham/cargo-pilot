package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.ActivityResponse;
import cargopilot.backend.common.history.ActivitySearch;
import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.history.RecordRef;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.persistence.BaseEntity;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
class JdbcHistory implements History {
    private static final String NEWEST_FIRST = " order by at desc, id desc limit :limit offset :offset";

    private final JdbcClient jdbc;
    private final HistoryRows rows;

    JdbcHistory(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.rows = new HistoryRows(json);
    }

    @Override
    public PageResult<ChangeResponse> changesOf(Class<? extends BaseEntity> type, long id, PageQuery query) {
        return page("common.change_log where module = :module and (entity = :entity and record_id = :id or owner_entity = :entity and owner_id = :id)",
                Map.of("module", RecordRef.moduleOf(type), "entity", type.getSimpleName(), "id", id), query, rows.changes());
    }

    @Override
    public PageResult<ActivityResponse> activities(ActivitySearch search, PageQuery query) {
        var conditions = new ArrayList<String>();
        var values = new LinkedHashMap<String, Object>();
        add(conditions, values, "at >= :from", "from", utc(search.from()));
        add(conditions, values, "at < :before", "before", utc(search.before()));
        add(conditions, values, "login_id = :login", "login", search.loginId());
        add(conditions, values, "screen = :screen", "screen", search.screen());
        add(conditions, values, "action = :action", "action", search.action() == null ? null : search.action().name());
        if (ActivitySearch.DONE.equals(search.result())) {
            conditions.add("coalesce(status, 0) < 400");
        } else if (ActivitySearch.REFUSED.equals(search.result())) {
            conditions.add("status >= 400");
        } else {
            add(conditions, values, "error_code = :error", "error", search.result());
        }
        return page("common.activity_log" + (conditions.isEmpty() ? "" : " where " + String.join(" and ", conditions)), values, query, HistoryRows::activity);
    }

    @Override
    public Optional<ActivityResponse> activity(long id) {
        return jdbc.sql("select * from common.activity_log where id = ?").param(id).query(HistoryRows::activity).optional();
    }

    /**
     * A trace alone is not enough: a caller can choose its id, and one trace can hold several calls.
     * A minute for an action without a duration, which was written inside its own transaction.
     */
    @Override
    public List<ChangeResponse> changesOf(ActivityResponse activity) {
        var start = Instant.ofEpochMilli(activity.at().epoch());
        long millis = activity.durationMs() == null ? 60_000 : activity.durationMs() + 1;
        return jdbc.sql("""
                select * from common.change_log where trace_id = :trace and login_id = :login and api_method = :method
                  and api_path is not distinct from :path and at between :start and :end order by id""")
                .param("trace", activity.traceId()).param("login", activity.loginId()).param("method", activity.apiMethod()).param("path", activity.apiPath())
                .param("start", utc(start)).param("end", utc(start.plusMillis(millis))).query(rows.changes()).list();
    }

    private <T> PageResult<T> page(String from, Map<String, ?> values, PageQuery query, RowMapper<T> mapper) {
        long total = jdbc.sql("select count(*) from " + from).params(values).query(Long.class).single();
        var items = jdbc.sql("select * from " + from + NEWEST_FIRST).params(values)
                .param("limit", query.size()).param("offset", (long) query.page() * query.size()).query(mapper).list();
        return new PageResult<>(items, query.page(), query.size(), total);
    }

    private static void add(List<String> conditions, Map<String, Object> values, String condition, String name, Object value) {
        if (value != null) {
            conditions.add(condition);
            values.put(name, value);
        }
    }

    private static OffsetDateTime utc(Instant moment) {
        return moment == null ? null : moment.atOffset(ZoneOffset.UTC);
    }
}
