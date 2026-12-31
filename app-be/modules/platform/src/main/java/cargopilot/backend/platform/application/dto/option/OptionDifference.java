package cargopilot.backend.platform.application.dto.option;

import cargopilot.backend.platform.domain.model.SettingType;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import tools.jackson.databind.JsonNode;

/**
 * What a file would change at one place. {@code now} or {@code then} is null when the place has, or would have, no value of its own.
 *
 * @param nowLocked whether users follow it. This, {@code thenLocked} and {@code columns} are only there for the columns of a screen
 */
public record OptionDifference(String place, String placeLabel, String name, String label, SettingType type, JsonNode now, JsonNode then,
        @JsonInclude(JsonInclude.Include.NON_NULL) Boolean nowLocked, @JsonInclude(JsonInclude.Include.NON_NULL) Boolean thenLocked,
        @JsonInclude(JsonInclude.Include.NON_NULL) List<NamedColumn> columns) {}
