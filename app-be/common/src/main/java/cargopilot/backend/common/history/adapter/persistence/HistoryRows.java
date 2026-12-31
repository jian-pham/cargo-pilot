package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.ActivityAction;
import cargopilot.backend.common.history.ActivityResponse;
import cargopilot.backend.common.history.ChangeAction;
import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.time.UserTime;
import cargopilot.backend.common.time.UserZone;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import org.springframework.jdbc.core.RowMapper;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectReader;
import tools.jackson.databind.json.JsonMapper;

/** Turns the rows of the history into what a screen shows, on the clock of the reader. */
class HistoryRows {
    private final JsonMapper json;
    /** A price must come back as it was written, not as the nearest binary number. */
    private final ObjectReader exact;

    HistoryRows(JsonMapper json) {
        this.json = json;
        this.exact = json.readerFor(JsonNode.class).with(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS);
    }

    RowMapper<ChangeResponse> changes() {
        var zone = UserZone.current();
        return (row, number) -> new ChangeResponse(row.getLong("id"), at(row, zone), row.getString("login_id"), row.getString("user_name"),
                row.getString("office_code"), row.getString("screen"), row.getString("api_method"), row.getString("api_path"), row.getString("trace_id"),
                row.getString("module"), row.getString("entity"), row.getLong("record_id"), row.getString("record_code"),
                ChangeAction.valueOf(row.getString("action")), fields(row.getString("changes"), zone));
    }

    static ActivityResponse activity(ResultSet row, int number) throws SQLException {
        return new ActivityResponse(row.getLong("id"), at(row, UserZone.current()), row.getString("login_id"), row.getString("user_name"),
                row.getString("office_code"), row.getString("screen"), row.getString("api_method"), row.getString("api_path"), row.getString("trace_id"),
                row.getString("module"), row.getString("entity"), row.getObject("record_id", Long.class), row.getString("record_code"),
                ActivityAction.valueOf(row.getString("action")), row.getObject("status", Integer.class), row.getString("error_code"),
                row.getObject("duration_ms", Long.class), row.getString("client_ip"));
    }

    private static UserTime at(ResultSet row, ZoneId zone) throws SQLException {
        return UserTime.of(row.getObject("at", OffsetDateTime.class).toInstant(), zone);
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
}
