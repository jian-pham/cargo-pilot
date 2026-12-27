package dev.cargopilot.platform.api;

import java.util.List;

/** Something that must be true of the record. {@code values} are texts, also of a field that is yes or no. */
public record ButtonCondition(String field, ButtonComparison comparison, List<String> values) {
    public ButtonCondition {
        values = values == null ? List.of() : List.copyOf(values);
    }
}
