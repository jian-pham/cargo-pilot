package dev.cargopilot.platform.constant;

import com.fasterxml.jackson.annotation.JsonProperty;

/** What kind of value a setting takes. */
public enum SettingType {
    @JsonProperty("boolean")
    BOOLEAN,
    @JsonProperty("number")
    NUMBER,
    @JsonProperty("text")
    TEXT,
    /** One of the values that the declaration lists. */
    @JsonProperty("choice")
    CHOICE
}
