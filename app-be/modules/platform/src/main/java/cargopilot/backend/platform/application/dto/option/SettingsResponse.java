package cargopilot.backend.platform.application.dto.option;

import cargopilot.backend.platform.application.dto.choice.ChoiceOption;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/**
 * What counts for one user on one screen, already decided between the levels.
 *
 * @param popups the values of each popup when this screen opens it
 * @param columns of the grid, in the order in which they stand
 * @param ownColumns whether this user arranged them, so there is something to undo
 * @param columnsLocked whether users follow the company
 * @param choices what each field with a choice list offers, inactive ones too, because records may have them
 * @param labels the names that the company gave to fields and columns, in the language of the user. Only those that it renamed
 */
public record SettingsResponse(String place, Map<String, JsonNode> values, Map<String, Map<String, JsonNode>> popups,
        List<ColumnResponse> columns, boolean ownColumns, boolean columnsLocked, Map<String, List<ChoiceOption>> choices,
        Map<String, String> labels) {}
