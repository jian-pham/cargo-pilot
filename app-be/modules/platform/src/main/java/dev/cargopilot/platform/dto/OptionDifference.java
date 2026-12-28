package dev.cargopilot.platform.dto;

import dev.cargopilot.platform.constant.SettingType;
import tools.jackson.databind.JsonNode;

/** What a file would change at one place. {@code now} or {@code then} is null when the place has, or would have, no value of its own. */
public record OptionDifference(String place, String placeLabel, String name, String label, SettingType type, JsonNode now, JsonNode then) {}
