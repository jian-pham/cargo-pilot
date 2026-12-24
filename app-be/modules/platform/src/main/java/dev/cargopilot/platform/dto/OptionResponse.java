package dev.cargopilot.platform.dto;

import dev.cargopilot.platform.constant.SettingType;
import java.util.List;
import tools.jackson.databind.JsonNode;

/**
 * One thing that a company can set.
 *
 * @param initial the value of the product
 * @param value of the company at the place of its subject, null while it follows the product
 * @param screens that follow the subject and can differ from it. Empty for a setting that only one screen has
 */
public record OptionResponse(String name, String label, String help, SettingType type, List<JsonNode> choices, Integer min, Integer max,
        JsonNode initial, JsonNode value, List<OnScreen> screens) {
    /** @param value of this screen, null while it follows the subject */
    public record OnScreen(String code, String name, JsonNode value) {}
}
