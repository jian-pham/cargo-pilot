package cargopilot.backend.platform.domain.model;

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
    TIME_ZONE,
    /** The columns of a grid in their order, with widths and what is hidden. No file declares it: a screen has it with its columns. */
    @JsonProperty("columns")
    COLUMNS,
    /** The company's name of a field or column, by language. No file declares it either. */
    @JsonProperty("label")
    LABEL
}
