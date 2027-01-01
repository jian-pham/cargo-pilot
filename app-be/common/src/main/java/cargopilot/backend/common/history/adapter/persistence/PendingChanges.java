package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.ChangeAction;
import cargopilot.backend.common.history.RecordRef;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/**
 * What one transaction changed. Hibernate reports a record in pieces: its columns, each of its collections, and again after
 * every flush. Here they become one change from the first old value to the last new one.
 */
class PendingChanges {
    private record Key(String module, String entity, Object id) {
        static Key of(EntityLayout layout, Object id) {
            return new Key(layout.module(), layout.entity(), id);
        }
    }

    private final Map<Key, RecordChange> changes = new LinkedHashMap<>();

    Collection<RecordChange> all() {
        return changes.values();
    }

    void created(EntityLayout layout, Object id, String code) {
        change(layout, id, code).is(ChangeAction.CREATE);
    }

    void deleted(EntityLayout layout, Object id, String code) {
        var change = change(layout, id, code);
        if (change.action() == ChangeAction.CREATE) {
            // Made and removed in one transaction: nobody ever saw it.
            changes.remove(Key.of(layout, id));
        } else {
            change.is(ChangeAction.DELETE);
        }
    }

    void field(EntityLayout layout, Object id, String code, String name, JsonNode before, JsonNode after) {
        change(layout, id, code).field(name, before, after);
    }

    void collection(EntityLayout layout, Object id, String code, String name, List<JsonNode> before, List<JsonNode> after) {
        change(layout, id, code).collection(name, before, after);
    }

    /** Of a line. Nothing to say when nothing of it is kept. */
    void belongsTo(EntityLayout layout, Object id, RecordRef owner) {
        var change = changes.get(Key.of(layout, id));
        if (change != null) {
            change.belongsTo(owner);
        }
    }

    private RecordChange change(EntityLayout layout, Object id, String code) {
        var change = changes.computeIfAbsent(Key.of(layout, id), key -> new RecordChange(layout, (Long) id));
        change.isCalled(code);
        return change;
    }
}
