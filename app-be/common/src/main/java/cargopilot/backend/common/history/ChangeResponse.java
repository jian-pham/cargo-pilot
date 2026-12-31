package cargopilot.backend.common.history;

import cargopilot.backend.common.time.UserTime;
import java.util.List;
import tools.jackson.databind.JsonNode;

/** One change of one record, as a screen shows it. */
public record ChangeResponse(long id, UserTime at, String loginId, String userName, String office, String screen, String apiMethod, String apiPath,
        String traceId, String module, String entity, long recordId, String recordCode, ChangeAction action, List<Field> changes) {
    /**
     * A field by its name in the entity. A moment is a UserTime, another record its id. For a list, {@code before} holds what
     * was taken away and {@code after} what was added.
     */
    public record Field(String field, JsonNode before, JsonNode after) {}
}
