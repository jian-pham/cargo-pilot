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
    CHOICE,
    /** The two letters of a country, or an empty text for none. */
    @JsonProperty("country")
    COUNTRY,
    /** The name of a time zone, or an empty text for none. */
    @JsonProperty("time-zone")
    TIME_ZONE
}
