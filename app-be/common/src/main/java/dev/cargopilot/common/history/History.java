package dev.cargopilot.common.history;

import dev.cargopilot.common.history.adapter.persistence.HistoryValues;
import dev.cargopilot.common.history.adapter.persistence.RecordRef;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.time.UserTime;
import dev.cargopilot.common.time.UserZone;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectReader;
import tools.jackson.databind.json.JsonMapper;

/**
 * Reads the history of the current company, newest first, on the clock of the reader. It checks no permission: a module shows
 * the changes of its own records to whoever may open them.
 */
@Component
public class History {
    private static final String NEWEST_FIRST = " order by at desc, id desc limit :limit offset :offset";

    private final JdbcClient jdbc;
    private final JsonMapper json;
    /** A price must come back as it was written, not as the nearest binary number. */
    private final ObjectReader exact;

    History(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.exact = json.readerFor(JsonNode.class).with(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS);
    }

    public PageResult<ChangeResponse> changesOf(Class<? extends BaseEntity> type, long id, PageQuery query) {
        return page("common.change_log where module = :module and entity = :entity and record_id = :id",
                Map.of("module", RecordRef.moduleOf(type), "entity", type.getSimpleName(), "id", id), query, changes());
    }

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
        return page("common.activity_log" + (conditions.isEmpty() ? "" : " where " + String.join(" and ", conditions)), values, query, History::activity);
    }

    public Optional<ActivityResponse> activity(long id) {
        return jdbc.sql("select * from common.activity_log where id = ?").param(id).query(History::activity).optional();
    }

    /**
     * What the action changed. A trace alone is not enough: a caller can choose its id, and one trace can hold several calls.
     * A minute for an action without a duration, which was written inside its own transaction.
     */
    public List<ChangeResponse> changesOf(ActivityResponse activity) {
        var start = Instant.ofEpochMilli(activity.at().epoch());
        long millis = activity.durationMs() == null ? 60_000 : activity.durationMs() + 1;
        return jdbc.sql("""
                select * from common.change_log where trace_id = :trace and login_id = :login and api_method = :method
                  and api_path is not distinct from :path and at between :start and :end order by id""")
                .param("trace", activity.traceId()).param("login", activity.loginId()).param("method", activity.apiMethod()).param("path", activity.apiPath())
                .param("start", utc(start)).param("end", utc(start.plusMillis(millis))).query(changes()).list();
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

    private static UserTime at(ResultSet row, ZoneId zone) throws SQLException {
        return UserTime.of(row.getObject("at", OffsetDateTime.class).toInstant(), zone);
    }

    private RowMapper<ChangeResponse> changes() {
        var zone = UserZone.current();
        return (row, number) -> new ChangeResponse(row.getLong("id"), at(row, zone), row.getString("login_id"), row.getString("user_name"),
                row.getString("office_code"), row.getString("screen"), row.getString("api_method"), row.getString("api_path"), row.getString("trace_id"),
                row.getString("module"), row.getString("entity"), row.getLong("record_id"), row.getString("record_code"),
                ChangeAction.valueOf(row.getString("action")), fields(row.getString("changes"), zone));
    }

    private List<ChangeResponse.Field> fields(String changes, ZoneId zone) {
        JsonNode stored = exact.readValue(changes);
        return stored.properties().stream()
                .map(field -> new ChangeResponse.Field(field.getKey(), shown(field.getValue().get(0), zone), shown(field.getValue().get(1), zone))).toList();
    }

    private JsonNode shown(JsonNode value, ZoneId zone) {
        return value.isObject() && value.size() == 1 && value.has(HistoryValues.EPOCH)
                ? json.valueToTree(UserTime.of(Instant.ofEpochMilli(value.get(HistoryValues.EPOCH).asLong()), zone)) : value;
    }

    private static ActivityResponse activity(ResultSet row, int number) throws SQLException {
        return new ActivityResponse(row.getLong("id"), at(row, UserZone.current()), row.getString("login_id"), row.getString("user_name"),
                row.getString("office_code"), row.getString("screen"), row.getString("api_method"), row.getString("api_path"), row.getString("trace_id"),
                row.getString("module"), row.getString("entity"), row.getObject("record_id", Long.class), row.getString("record_code"),
                ActivityAction.valueOf(row.getString("action")), row.getObject("status", Integer.class), row.getString("error_code"),
                row.getObject("duration_ms", Long.class), row.getString("client_ip"));
    }
}
