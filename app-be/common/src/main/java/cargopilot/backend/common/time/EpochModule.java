package cargopilot.backend.common.time;

import java.time.Instant;
import org.springframework.stereotype.Component;
import tools.jackson.core.JsonGenerator;
import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.deser.std.StdDeserializer;
import tools.jackson.databind.module.SimpleModule;
import tools.jackson.databind.ser.std.StdSerializer;

/**
 * An Instant in JSON is a number of milliseconds, both ways. Jackson's own numbers are seconds. Its switch for
 * numbers is not used either: it would also turn calendar dates into arrays.
 */
@Component
class EpochModule extends SimpleModule {
    EpochModule() {
        addSerializer(Instant.class, new StdSerializer<>(Instant.class) {
            @Override
            public void serialize(Instant moment, JsonGenerator json, SerializationContext context) {
                json.writeNumber(moment.toEpochMilli());
            }
        });
        addDeserializer(Instant.class, new StdDeserializer<>(Instant.class) {
            @Override
            public Instant deserialize(JsonParser json, DeserializationContext context) {
                return json.currentToken() == JsonToken.VALUE_NUMBER_INT ? Instant.ofEpochMilli(json.getLongValue())
                        : (Instant) context.handleUnexpectedToken(Instant.class, json);
            }
        });
    }
}
