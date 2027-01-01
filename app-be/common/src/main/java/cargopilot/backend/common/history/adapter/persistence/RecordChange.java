package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.ChangeAction;
import cargopilot.backend.common.history.RecordRef;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

/** What one transaction did to one record, from the first old value of each field to the last new one. */
class RecordChange {
    private record Values(JsonNode before, JsonNode after) {}

    private record Members(List<JsonNode> before, List<JsonNode> after) {}

    private final EntityLayout layout;
    private final long id;
    private String code;
    /** Of a line: the record that it belongs to. Otherwise null. */
    private RecordRef owner;
    private ChangeAction action = ChangeAction.UPDATE;
    private final Map<String, Values> fields = new LinkedHashMap<>();
    private final Map<String, Members> collections = new LinkedHashMap<>();

    RecordChange(EntityLayout layout, long id) {
        this.layout = layout;
        this.id = id;
    }

    RecordRef record() {
        return new RecordRef(layout.module(), layout.entity(), id, code);
    }

    RecordRef owner() {
        return owner;
    }

    void belongsTo(RecordRef owner) {
        this.owner = owner;
    }

    ChangeAction action() {
        return action;
    }

    void is(ChangeAction action) {
        this.action = action;
    }

    void isCalled(String code) {
        this.code = code;
    }

    void field(String name, JsonNode before, JsonNode after) {
        fields.merge(name, new Values(before, after), (first, last) -> new Values(first.before(), last.after()));
    }

    void collection(String name, List<JsonNode> before, List<JsonNode> after) {
        collections.merge(name, new Members(before, after), (first, last) -> new Members(first.before(), last.after()));
    }

    /** {"phone": ["old", "new"]}. Of a collection only what was taken away and what was added: {"permissions": [["partner:write"], []]}. */
    ObjectNode differences() {
        var differences = JsonNodeFactory.instance.objectNode();
        if (action == ChangeAction.CREATE) {
            return differences;
        }
        fields.forEach((name, values) -> {
            if (!values.before().equals(values.after())) {
                differences.putArray(name).add(values.before()).add(values.after());
            }
        });
        collections.forEach((name, members) -> {
            var gone = without(members.before(), members.after());
            var added = without(members.after(), members.before());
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
