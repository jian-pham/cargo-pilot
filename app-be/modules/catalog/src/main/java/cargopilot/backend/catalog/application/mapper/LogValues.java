package cargopilot.backend.catalog.application.mapper;

import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** The values of the log are stored as JSON and answered as an object. */
@Component
class LogValues {
    private static final TypeReference<Map<String, Object>> VALUES = new TypeReference<>() {};

    private final JsonMapper json;

    LogValues(JsonMapper json) {
        this.json = json;
    }

    Map<String, Object> toValues(String stored) {
        return stored == null ? null : json.readValue(stored, VALUES);
    }
}
