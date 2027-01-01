package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.ChangeAction;
import cargopilot.backend.common.history.CurrentCall;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import org.slf4j.MDC;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Writes the changes of a transaction, over its own connection, with the call that made them. */
class ChangeWriter {
    private static final String INSERT = """
            insert into common.change_log (at, login_id, user_name, office_code, screen, api_method, api_path, trace_id,
              module, entity, record_id, record_code, owner_entity, owner_id, action, changes)
            values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb)""";

    private final JsonMapper json;

    ChangeWriter(JsonMapper json) {
        this.json = json;
    }

    void write(Connection connection, Collection<RecordChange> changes) throws SQLException {
        var call = CurrentCall.get();
        var at = OffsetDateTime.ofInstant(Instant.now().truncatedTo(ChronoUnit.MILLIS), ZoneOffset.UTC);
        try (var insert = connection.prepareStatement(INSERT)) {
            boolean any = false;
            for (RecordChange change : changes) {
                var differences = change.differences();
                if (change.action() == ChangeAction.UPDATE && differences.isEmpty()) {
                    continue;
                }
                any = true;
                add(insert, at, call, change, differences);
                if (call != null) {
                    // Who adds a line changed the record that it belongs to.
                    call.changed(change.owner() == null ? change.record() : change.owner());
                }
            }
            if (any) {
                insert.executeBatch();
            }
        }
    }

    private void add(PreparedStatement insert, OffsetDateTime at, CurrentCall call, RecordChange change, ObjectNode differences) throws SQLException {
        boolean known = call != null && call.loginId() != null;
        var record = change.record();
        var owner = change.owner();
        Object[] row = {at, known ? call.loginId() : CurrentCall.SYSTEM, known ? call.userName() : null, known ? call.office() : null,
            call == null ? null : call.screen(), call == null ? null : call.method(), call == null ? null : call.path(), MDC.get("traceId"),
            record.module(), record.entity(), record.id(), record.code(), owner == null ? null : owner.entity(), owner == null ? null : owner.id(), change.action().name(), json.writeValueAsString(differences)};
        for (int i = 0; i < row.length; i++) {
            insert.setObject(i + 1, row[i]);
        }
        insert.addBatch();
    }
}
