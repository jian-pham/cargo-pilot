package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.i18n.Countries;
import cargopilot.backend.common.time.TimeZones;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import tools.jackson.databind.JsonNode;

/**
 * One thing that can be set, as {@link SettingDeclarations} has it.
 *
 * @param initial the value of the product
 * @param choices for a CHOICE
 * @param min for a NUMBER
 * @param max for a NUMBER, and the longest TEXT or LABEL
 * @param taste a user may have a value of their own
 */
public record Setting(SettingType type, @JsonProperty("default") JsonNode initial, List<JsonNode> choices, Integer min, Integer max, boolean taste) {
    /** Whether this can be a value of the setting. Columns and names have parts that can be wrong alone, so OptionValues reads them. */
    public boolean allows(JsonNode value) {
        return switch (type) {
            case BOOLEAN -> value.isBoolean();
            case COUNTRY -> value.isString() && (value.asString().isEmpty() || Countries.exists(value.asString()));
            case TIME_ZONE -> value.isString() && (value.asString().isEmpty() || TimeZones.find(value.asString()).isPresent());
            case CHOICE -> choices.contains(value);
            case TEXT -> value.isString() && (max == null || value.asString().length() <= max);
            case NUMBER -> value.isNumber() && (min == null || value.asDouble() >= min) && (max == null || value.asDouble() <= max);
            case COLUMNS, LABEL -> false;
        };
    }
}
