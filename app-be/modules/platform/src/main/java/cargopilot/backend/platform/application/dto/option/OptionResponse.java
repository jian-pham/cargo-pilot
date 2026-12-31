package cargopilot.backend.platform.application.dto.option;

import cargopilot.backend.platform.domain.model.SettingType;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import tools.jackson.databind.JsonNode;

/**
 * One thing that a company can set.
 *
 * @param initial the value of the product
 * @param value of the company at the place of its subject, null while it follows the product
 * @param screens that follow the subject and can differ from it. Empty for a setting that only one screen has
 * @param locked whether users follow the columns of the company. This and {@code columns} are only there for the columns of a screen
 * @param columns that can be arranged, in the order of the product
 */
public record OptionResponse(String name, String label, String help, SettingType type, List<JsonNode> choices, Integer min, Integer max,
        JsonNode initial, JsonNode value, List<OnScreen> screens,
        @JsonInclude(JsonInclude.Include.NON_NULL) Boolean locked, @JsonInclude(JsonInclude.Include.NON_NULL) List<NamedColumn> columns) {
    /** @param value of this screen, null while it follows the subject */
    public record OnScreen(String code, String name, JsonNode value) {}
}
