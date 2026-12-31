package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.common.rules.Rule;
import jakarta.validation.constraints.NotNull;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/**
 * A rule and the values that somebody typed to see what it does. They are of no real record.
 *
 * @param before by field, as if stored. Null for a new record
 */
public record RuleTrial(@NotNull Rule rule, Map<String, String> before, @NotNull Map<String, String> now) {
    public RuleTrial {
        before = before == null ? null : withoutNull(before);
        now = now == null ? null : withoutNull(now);
    }

    private static Map<String, String> withoutNull(Map<String, String> typed) {
        var values = new HashMap<String, String>();
        typed.forEach((field, value) -> values.put(field, Objects.requireNonNullElse(value, "")));
        return values;
    }
}
