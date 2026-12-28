package dev.cargopilot.common.history.adapter.persistence;

import dev.cargopilot.common.history.ChangeAction;
import dev.cargopilot.common.history.CurrentCall;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.MDC;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

/**
 * What one transaction changed. Hibernate reports a record in pieces: its columns, each of its collections, and again after
 * every flush. Here they become one change from the first old value to the last new one, written just before the commit.
 */
class PendingChanges {
    private record Key(String module, String entity, Object id) {
        static Key of(EntityLayout layout, Object id) {
            return new Key(layout.module(), layout.entity(), id);
        }
    }

    private static class Change {
        final EntityLayout layout;
        final long id;
        ChangeAction action = ChangeAction.UPDATE;
        String code;
        final Map<String, JsonNode[]> fields = new LinkedHashMap<>();
        final Map<String, List<JsonNode>[]> collections = new LinkedHashMap<>();

        Change(EntityLayout layout, long id) {
            this.layout = layout;
            this.id = id;
        }
    }

    private final Map<Key, Change> changes = new LinkedHashMap<>();

    void created(EntityLayout layout, Object id, String code) {
        var change = change(layout, id, code);
        change.action = ChangeAction.CREATE;
    }

    void deleted(EntityLayout layout, Object id, String code) {
        var change = change(layout, id, code);
        if (change.action == ChangeAction.CREATE) {
            // Made and removed in one transaction: nobody ever saw it.
            changes.remove(Key.of(layout, id));
        } else {
            change.action = ChangeAction.DELETE;
        }
    }

    void field(EntityLayout layout, Object id, String code, String name, JsonNode before, JsonNode after) {
        change(layout, id, code).fields.merge(name, new JsonNode[] {before, after}, (first, last) -> new JsonNode[] {first[0], last[1]});
    }

    @SuppressWarnings("unchecked")
    void collection(EntityLayout layout, Object id, String code, String name, List<JsonNode> before, List<JsonNode> after) {
        change(layout, id, code).collections.merge(name, new List[] {before, after}, (first, last) -> new List[] {first[0], last[1]});
    }

    private Change change(EntityLayout layout, Object id, String code) {
        var change = changes.computeIfAbsent(Key.of(layout, id), key -> new Change(layout, (Long) id));
        change.code = code;
        return change;
    }

    void write(Connection connection, JsonMapper json) throws SQLException {
        var call = CurrentCall.get();
        boolean known = call != null && call.loginId() != null;
        var at = OffsetDateTime.ofInstant(Instant.now().truncatedTo(ChronoUnit.MILLIS), ZoneOffset.UTC);
        try (var insert = connection.prepareStatement("""
                insert into common.change_log (at, login_id, user_name, office_code, screen, api_method, api_path, trace_id,
                  module, entity, record_id, record_code, action, changes)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb)""")) {
            boolean any = false;
            for (Change change : changes.values()) {
                var differences = differences(change);
                if (change.action == ChangeAction.UPDATE && differences.isEmpty()) {
                    continue;
                }
                any = true;
                Object[] row = {at, known ? call.loginId() : CurrentCall.SYSTEM, known ? call.userName() : null, known ? call.office() : null,
                    call == null ? null : call.screen(), call == null ? null : call.method(), call == null ? null : call.path(), MDC.get("traceId"),
                    change.layout.module(), change.layout.entity(), change.id, change.code, change.action.name(), json.writeValueAsString(differences)};
                for (int i = 0; i < row.length; i++) {
                    insert.setObject(i + 1, row[i]);
                }
                insert.addBatch();
                if (call != null) {
                    call.changed(new RecordRef(change.layout.module(), change.layout.entity(), change.id, change.code));
                }
            }
            if (any) {
                insert.executeBatch();
            }
        }
    }

    /** {"phone": ["old", "new"]}. Of a collection only what was taken away and what was added: {"permissions": [["partner:write"], []]}. */
    private static ObjectNode differences(Change change) {
        var differences = JsonNodeFactory.instance.objectNode();
        if (change.action == ChangeAction.CREATE) {
            return differences;
        }
        change.fields.forEach((name, values) -> {
            if (!values[0].equals(values[1])) {
                differences.putArray(name).add(values[0]).add(values[1]);
            }
        });
        change.collections.forEach((name, values) -> {
            var gone = without(values[0], values[1]);
            var added = without(values[1], values[0]);
            if (!gone.isEmpty() || !added.isEmpty()) {
                differences.putArray(name).add(gone).add(added);
            }
        });
        return differences;
    }

    private static ArrayNode without(List<JsonNode> all, List<JsonNode> some) {
        var left = new ArrayList<>(all);
        some.forEach(left::remove);
        return JsonNodeFactory.instance.arrayNode().addAll(left);
    }
}
